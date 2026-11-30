import { cardCopyFields, isKoreanCardCopy, protectedCardTerms } from '../../academy/card-copy.mjs';

const targets = { en: 'EN-US', ja: 'JA', zh: 'ZH-HANS', fr: 'FR' };
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
const xmlEscape = (text) => text.replace(/[&<>"']/g, (character) => entities[character]);
const xmlDecode = (text) => text.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);/g, (entity, name) => {
  if (name.startsWith('#x')) return String.fromCodePoint(Number.parseInt(name.slice(2), 16));
  if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)));
  return Object.keys(entities).find((character) => entities[character] === entity) ?? entity;
});

function protectTerms(text) {
  let offset = 0;
  let marked = '<copy>';
  for (const match of text.matchAll(protectedCardTerms)) {
    marked += xmlEscape(text.slice(offset, match.index)) + `<keep>${xmlEscape(match[0])}</keep>`;
    offset = match.index + match[0].length;
  }
  return marked + xmlEscape(text.slice(offset)) + '</copy>';
}

function translatedText({ text }, original) {
  if (typeof text !== 'string') throw new Error('translation-unavailable');
  const markup = text.trim().match(/^<copy>([\s\S]*)<\/copy>$/)?.[1]?.replace(/<\/?keep>/g, '');
  if (!markup || markup.includes('<')) throw new Error('translation-unavailable');
  const result = xmlDecode(markup).trim();
  if (!result || JSON.stringify(result.match(protectedCardTerms)?.sort()) !== JSON.stringify(original.match(protectedCardTerms)?.sort())) {
    throw new Error('translation-unavailable');
  }
  return result;
}

async function translateText(originals, target, key, request, source) {
  const host = key.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com';
  const texts = [...new Set(originals)].filter((text) => /\p{L}/u.test(text.replace(protectedCardTerms, '')));
  const groups = [];
  let group = [];
  let bytes = 0;
  for (const original of texts) {
    const markup = protectTerms(original);
    const size = Buffer.byteLength(JSON.stringify(markup)) + 1;
    if (group.length === 50 || bytes + size > 120_000) {
      groups.push(group);
      group = [];
      bytes = 0;
    }
    group.push({ original, markup });
    bytes += size;
  }
  if (group.length) groups.push(group);
  const results = await Promise.all(groups.map(async (batch) => {
    const response = await request(`https://${host}/v2/translate`, {
      method: 'POST',
      headers: { Authorization: `DeepL-Auth-Key ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: batch.map(({ markup }) => markup),
        source_lang: source, target_lang: target, tag_handling: 'xml', ignore_tags: ['keep'],
      }),
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });
    if (!response.ok) throw new Error('translation-unavailable');
    const { translations } = await response.json();
    if (!Array.isArray(translations) || translations.length !== batch.length) throw new Error('translation-unavailable');
    return batch.map(({ original }, index) => [original, translatedText(translations[index] ?? {}, original)]);
  }));
  return new Map(results.flat());
}

export async function translatePendingCardCopy(copies, key = process.env.DEEPL_AUTH_KEY?.trim(), request = fetch) {
  if (!copies.some((copy) => copy.pending)) return copies;
  if (!key) throw new Error('translation-unavailable');
  const resolved = structuredClone(copies);
  const entries = resolved.flatMap((copy) => cardCopyFields.filter((field) => copy.pending?.[field])
    .map((field) => ({ copy, field })));
  const legacy = entries.filter(({ copy, field }) => copy.recover?.[field]);
  if (legacy.length) {
    const recovered = await translateText(legacy.map(({ copy, field }) => copy.recover[field]), 'KO', key, request);
    for (const { copy, field } of legacy) {
      const korean = recovered.get(copy.recover[field]);
      if (korean && isKoreanCardCopy(korean) && korean.length <= (field === 'title' ? 120 : 1000)) copy.ko[field] = korean;
    }
  }

  const originals = entries.map(({ copy, field }) => copy.ko[field]);
  await Promise.all(Object.entries(targets).map(async ([locale, target]) => {
    const translated = await translateText(originals, target, key, request, 'KO');
    for (const { copy, field } of entries) {
      const original = copy.ko[field];
      (copy[locale] ??= {})[field] = translated.get(original) ?? original;
    }
  }));
  for (const copy of resolved) {
    delete copy.pending;
    delete copy.recover;
  }
  return resolved;
}

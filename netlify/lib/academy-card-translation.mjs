import { cardCopyFields } from '../../academy/card-copy.mjs';

const targets = { ko: 'KO', en: 'EN-US', ja: 'JA', zh: 'ZH-HANS', fr: 'FR' };
const protectedTerms = /(?<![A-Za-z0-9_])(?:Seedance 2\.5|Kling 4|toastai|AI)(?![A-Za-z0-9_])/g;
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
const xmlEscape = (text) => text.replace(/[&<>"']/g, (character) => entities[character]);
const xmlDecode = (text) => text.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);/g, (entity, name) => {
  if (name.startsWith('#x')) return String.fromCodePoint(Number.parseInt(name.slice(2), 16));
  if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)));
  return Object.keys(entities).find((character) => entities[character] === entity) ?? entity;
});

function translatedText({ text, detected_source_language: source }, original, target) {
  if (typeof text !== 'string' || typeof source !== 'string') throw new Error('translation-unavailable');
  if (source.split('-')[0] === target.split('-')[0]) return original;
  const markup = text.trim().match(/^<copy>([\s\S]*)<\/copy>$/)?.[1]?.replace(/<\/?keep>/g, '');
  if (!markup || markup.includes('<')) throw new Error('translation-unavailable');
  const result = xmlDecode(markup).trim();
  if (!result || JSON.stringify(result.match(protectedTerms)?.sort()) !== JSON.stringify(original.match(protectedTerms)?.sort())) {
    throw new Error('translation-unavailable');
  }
  return result;
}

export async function translatePendingCardCopy(copies, key = process.env.DEEPL_AUTH_KEY?.trim(), request = fetch) {
  if (!key || !copies.some((copy) => copy.pending)) return copies;
  const resolved = structuredClone(copies);
  const entries = resolved.flatMap((copy) => cardCopyFields.filter((field) => copy.pending?.[field])
    .map((field) => ({ copy, field, original: copy.pending[field] })));
  const translatable = entries.filter(({ original }) => /\p{L}/u.test(original.replace(protectedTerms, '')));
  const host = key.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com';

  await Promise.all(Object.entries(targets).map(async ([locale, target]) => {
    for (const { copy, field, original } of entries) (copy[locale] ??= {})[field] = original;
    if (!translatable.length) return;
    const response = await request(`https://${host}/v2/translate`, {
      method: 'POST',
      headers: { Authorization: `DeepL-Auth-Key ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: translatable.map(({ original }) => `<copy>${xmlEscape(original).replace(protectedTerms, '<keep>$&</keep>')}</copy>`),
        target_lang: target, tag_handling: 'xml', ignore_tags: ['keep'],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('translation-unavailable');
    const { translations } = await response.json();
    if (!Array.isArray(translations) || translations.length !== translatable.length) throw new Error('translation-unavailable');
    translatable.forEach(({ copy, field, original }, index) => {
      copy[locale][field] = translatedText(translations[index] ?? {}, original, target);
    });
  }));

  for (const copy of resolved) delete copy.pending;
  return resolved;
}

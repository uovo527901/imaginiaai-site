import { academyText } from './academy-copy.mjs';

export const cardCopyLanguages = ['ko', 'en', 'ja', 'zh', 'fr'];
export const cardCopyFields = ['title', 'description'];
export const protectedCardTerms = /(?<![A-Za-z0-9_])(?:Seedance 2\.5|Kling 4|toastai|AI)(?![A-Za-z0-9_])/g;

const toolTitles = {
  'Smart Shot': '스마트 샷', 'Resize Video': '영상 크기 조정', 'Dub Video': '영상 더빙',
  'Replace Background': '배경 교체', 'Relight Video': '영상 조명 바꾸기', 'Lip-Sync': '립싱크',
};

export function isKoreanCardCopy(text) {
  return /\p{Script=Hangul}/u.test(text) || !/\p{L}/u.test(text.replace(protectedCardTerms, ''));
}

function defaultCopy(card, field, language) {
  const korean = field === 'title' ? toolTitles[card.title] ?? card.title : card.description;
  return academyText(language, korean ?? (field === 'title' ? '제목 없음' : '설명 없음'));
}

function koreanSource(card, translations, field) {
  const fallback = defaultCopy(card, field, 'ko');
  if (translations?.sourceLanguage === 'ko') return { text: translations.ko[field] };
  const original = translations?.ko?.[field] ?? translations?.pending?.[field];
  if (!original) return { text: fallback };
  if (/^remplacement de l['’]arrière-plan$/iu.test(original.trim())) return { text: '배경 바꾸기' };
  if (isKoreanCardCopy(original)) return { text: original };
  if (card[field] && (original === card[field] || cardCopyLanguages.some((locale) => original === defaultCopy(card, field, locale)))) {
    return { text: fallback };
  }
  return { text: fallback, legacy: original };
}

export function readCardCopy(card, language, translations = card.translations) {
  return Object.fromEntries(cardCopyFields.map((field) => {
    const { text } = koreanSource(card, translations, field);
    const localized = translations?.ko?.[field] === text && translations[language]?.[field];
    const fallback = text === defaultCopy(card, field, 'ko') ? defaultCopy(card, field, language) : academyText(language, text);
    return [field, localized || fallback];
  }));
}

export function prepareCardCopy(card, previous, values) {
  const copy = previous?.sourceLanguage === 'ko' ? structuredClone(previous) : { sourceLanguage: 'ko', ko: {} };
  for (const field of cardCopyFields) {
    const { text, legacy } = koreanSource(card, previous, field);
    const original = values?.[field] ?? text;
    if (legacy && original === text) (copy.recover ??= {})[field] = legacy;
    if (copy.ko[field] === original) continue;
    if (!legacy && copy.recover) delete copy.recover[field];
    copy.ko[field] = original;
    for (const locale of cardCopyLanguages) {
      if (locale === 'ko') continue;
      const prior = previous?.sourceLanguage !== 'ko' && previous?.ko?.[field] === original && previous[locale]?.[field];
      if (prior) (copy[locale] ??= {})[field] = prior;
      else if (copy[locale]) delete copy[locale][field];
    }
    (copy.pending ??= {})[field] = original;
  }
  return copy;
}

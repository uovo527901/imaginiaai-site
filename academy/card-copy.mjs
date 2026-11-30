import { academyText } from './academy-copy.mjs';

export const cardCopyLanguages = ['ko', 'en', 'ja', 'zh', 'fr'];
export const cardCopyFields = ['title', 'description'];

export function readCardCopy(card, language, translations = card.translations) {
  return Object.fromEntries(cardCopyFields.map((field) => {
    const builtIn = academyText(language, card[field]);
    const pending = translations?.pending?.[field];
    const matchesBuiltIn = pending && cardCopyLanguages.some((locale) => academyText(locale, card[field]) === pending);
    return [field, translations?.[language]?.[field] ?? (matchesBuiltIn ? builtIn : pending) ?? builtIn];
  }));
}

export function prepareCardCopy(card, previous, values, language) {
  const translations = structuredClone(previous ?? {});
  const displayed = readCardCopy(card, language, previous);
  for (const field of cardCopyFields) {
    if (values[field] === displayed[field]) {
      if (!previous) {
        for (const locale of cardCopyLanguages) {
          (translations[locale] ??= {})[field] = academyText(locale, card[field]);
        }
      }
      continue;
    }
    for (const locale of cardCopyLanguages) {
      if (translations[locale]) delete translations[locale][field];
    }
    (translations.pending ??= {})[field] = values[field];
  }
  return translations;
}

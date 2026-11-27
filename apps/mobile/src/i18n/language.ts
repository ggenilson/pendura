import * as Localization from 'expo-localization';

export type Language = 'pt-PT' | 'en';

export type LanguagePreference = 'system' | Language;

export const LANGUAGES: readonly Language[] = ['pt-PT', 'en'];

export const LANGUAGE_PREFERENCES: readonly LanguagePreference[] = ['system', ...LANGUAGES];

/** Portugal first: anything that isn't English falls back to European Portuguese. */
const DEFAULT_LANGUAGE: Language = 'pt-PT';

export const isLanguagePreference = (value: unknown): value is LanguagePreference =>
  typeof value === 'string' && (LANGUAGE_PREFERENCES as readonly string[]).includes(value);

export const deviceLanguage = (): Language => {
  for (const locale of Localization.getLocales()) {
    const code = locale.languageTag.toLowerCase();
    if (code.startsWith('pt')) return 'pt-PT';
    if (code.startsWith('en')) return 'en';
  }
  return DEFAULT_LANGUAGE;
};

export const languageOf = (preference: LanguagePreference): Language =>
  preference === 'system' ? deviceLanguage() : preference;

/** The BCP 47 locale for dates and numbers. */
export const localeOf = (language: string) => (language.startsWith('en') ? 'en-GB' : 'pt-PT');

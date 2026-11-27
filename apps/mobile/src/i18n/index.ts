import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { StorageKey } from '@/constants/storage-keys';
import en from '@/i18n/locales/en.json';
import pt from '@/i18n/locales/pt-PT.json';
import { isLanguagePreference, languageOf, localeOf, type Language } from '@/i18n/language';
import { deviceStorage } from '@/lib/device-storage';

/**
 * European Portuguese (launch language) and English. The stored preference wins, then the
 * device language; anything else falls back to pt-PT (§10).
 */
const stored = deviceStorage.read<string>(StorageKey.LANGUAGE);

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources: { 'pt-PT': { translation: pt }, en: { translation: en } },
  lng: languageOf(isLanguagePreference(stored) ? stored : 'system'),
  fallbackLng: 'pt-PT',
  interpolation: { escapeValue: false },
  returnNull: false,
});

/** The language in use right now. */
export const currentLanguage = (): Language => (i18n.language === 'en' ? 'en' : 'pt-PT');

/** Locale for Intl/toLocale* formatting. */
export const currentLocale = () => localeOf(i18n.language);

export { i18n };

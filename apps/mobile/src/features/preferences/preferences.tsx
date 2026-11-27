import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance } from 'react-native';

import { StorageKey } from '@/constants/storage-keys';
import { i18n } from '@/i18n';
import { isLanguagePreference, languageOf, type LanguagePreference } from '@/i18n/language';
import { deviceStorage } from '@/lib/device-storage';

export type ThemePreference = 'dark' | 'light' | 'system';

export const THEME_PREFERENCES: readonly ThemePreference[] = ['dark', 'light', 'system'];

const isThemePreference = (value: unknown): value is ThemePreference =>
  typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value);

const applyTheme = (preference: ThemePreference) => {
  Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
};

/** Dark by default (§4.9); read synchronously so the first frame already has the right theme. */
const storedTheme = (): ThemePreference => {
  const stored = deviceStorage.read<string>(StorageKey.THEME);
  return isThemePreference(stored) ? stored : 'dark';
};

applyTheme(storedTheme());

const storedLanguage = (): LanguagePreference => {
  const stored = deviceStorage.read<string>(StorageKey.LANGUAGE);
  return isLanguagePreference(stored) ? stored : 'system';
};

type PreferencesValue = {
  theme: ThemePreference;
  setTheme: (preference: ThemePreference) => void;
  language: LanguagePreference;
  setLanguage: (preference: LanguagePreference) => void;
};

const PreferencesContext = createContext<PreferencesValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>(storedTheme);
  const [language, setLanguageState] = useState<LanguagePreference>(storedLanguage);

  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => {
    void i18n.changeLanguage(languageOf(language));
  }, [language]);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    deviceStorage.write(StorageKey.THEME, next);
  }, []);

  const setLanguage = useCallback((next: LanguagePreference) => {
    setLanguageState(next);
    deviceStorage.write(StorageKey.LANGUAGE, next);
  }, []);

  const value = useMemo(() => ({ theme, setTheme, language, setLanguage }), [theme, setTheme, language, setLanguage]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used within PreferencesProvider');
  return value;
}

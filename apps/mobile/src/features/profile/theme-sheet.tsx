import { router } from 'expo-router';
import { Moon, SunMedium, SunMoon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { OptionCard } from '@/components/kit';
import { THEME_PREFERENCES, usePreferences, type ThemePreference } from '@/features/preferences/preferences';
import { SheetLayout } from '@/features/profile/sheet-layout';

const ICONS: Record<ThemePreference, typeof Moon> = { dark: Moon, light: SunMedium, system: SunMoon };

export default function ThemeSheet() {
  const { t } = useTranslation();
  const { theme, setTheme } = usePreferences();
  return (
    <SheetLayout title={t('profile.theme')}>
      {THEME_PREFERENCES.map((option) => (
        <OptionCard
          key={option}
          testID={`theme-${option}`}
          icon={ICONS[option]}
          title={t(`profile.themes.${option}`)}
          selected={theme === option}
          onPress={() => {
            setTheme(option);
            router.back();
          }}
        />
      ))}
    </SheetLayout>
  );
}

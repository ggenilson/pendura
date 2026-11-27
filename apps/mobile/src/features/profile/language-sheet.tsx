import { router } from 'expo-router';
import { Globe, Languages, Smartphone } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { OptionCard } from '@/components/kit';
import { usePreferences } from '@/features/preferences/preferences';
import { SheetLayout } from '@/features/profile/sheet-layout';
import { LANGUAGE_PREFERENCES, type LanguagePreference } from '@/i18n/language';

const ICONS: Record<LanguagePreference, typeof Globe> = { system: Smartphone, 'pt-PT': Languages, en: Globe };

/** Automatic (the phone's language), Português or English. */
export default function LanguageSheet() {
  const { t } = useTranslation();
  const { language, setLanguage } = usePreferences();
  return (
    <SheetLayout title={t('profile.language')}>
      {LANGUAGE_PREFERENCES.map((option) => (
        <OptionCard
          key={option}
          testID={`language-${option}`}
          icon={ICONS[option]}
          title={t(`profile.languages.${option}`)}
          selected={language === option}
          onPress={() => {
            setLanguage(option);
            router.back();
          }}
        />
      ))}
    </SheetLayout>
  );
}

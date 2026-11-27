import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { PressableScale, Text } from '@/components/kit';
import { Radius, Space } from '@/constants/theme';
import { usePreferences } from '@/features/preferences/preferences';
import { currentLanguage } from '@/i18n';
import { LANGUAGES, type Language } from '@/i18n/language';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';

const SHORT: Record<Language, string> = { 'pt-PT': 'PT', en: 'EN' };

/** A compact PT / EN switch for the welcome screen. */
export function LanguageToggle() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { setLanguage } = usePreferences();
  const active = currentLanguage();
  return (
    <View style={[styles.wrap, { backgroundColor: theme.surface, borderColor: theme.border }]} accessibilityRole="radiogroup" accessibilityLabel={t('profile.language')}>
      {LANGUAGES.map((language) => {
        const selected = language === active;
        return (
          <PressableScale
            key={language}
            testID={`welcome-language-${language}`}
            onPress={() => {
              haptics.select();
              setLanguage(language);
            }}
            accessibilityRole="radio"
            accessibilityLabel={t(`profile.languages.${language}`)}
            accessibilityState={{ selected }}
            hitSlop={6}
            style={[styles.option, selected && { backgroundColor: theme.accentSoft }]}>
            <Text variant="captionStrong" color={selected ? 'accentText' : 'textMuted'}>
              {SHORT[language]}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', borderWidth: 1, borderRadius: Radius.chip, padding: 3, alignSelf: 'flex-end' },
  option: { minWidth: 44, height: 32, borderRadius: Radius.chip, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Space.md },
});

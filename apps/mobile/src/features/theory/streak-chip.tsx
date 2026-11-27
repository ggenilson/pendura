import { Flame } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/components/kit';
import { Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** The streak flame: amber when alive, grey when it is zero. */
export function StreakChip({ streak }: { streak: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const alive = streak > 0;
  return (
    <View
      style={[styles.chip, { backgroundColor: alive ? theme.accentSoft : theme.surfaceRaised }]}
      accessible
      accessibilityLabel={alive ? t('theory.streak', { count: streak }) : t('theory.streakZero')}
      testID="theory-streak">
      <Icon icon={Flame} size={16} color={alive ? 'accentText' : 'textFaint'} strokeWidth={2.4} />
      <Text variant="calloutStrong" color={alive ? 'accentText' : 'textMuted'}>
        {streak}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: Space.xs, height: 34, paddingHorizontal: Space.md, borderRadius: Radius.chip },
});

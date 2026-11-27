import { StyleSheet, View } from 'react-native';

import { MinTouch, Radius, Space, type ThemeColor } from '@/constants/theme';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconComponent } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

export type ChipTone = 'neutral' | 'accent' | 'success' | 'danger' | 'warning' | 'info';

const TONES: Record<ChipTone, { fg: ThemeColor; bg: ThemeColor }> = {
  neutral: { fg: 'textMuted', bg: 'surfaceRaised' },
  accent: { fg: 'accentText', bg: 'accentSoft' },
  success: { fg: 'success', bg: 'successSoft' },
  danger: { fg: 'danger', bg: 'dangerSoft' },
  warning: { fg: 'warning', bg: 'warningSoft' },
  info: { fg: 'info', bg: 'infoSoft' },
};

/** A pill. With `onPress` it becomes a selectable chip (44 pt target). */
export function Chip({
  label,
  icon,
  tone = 'neutral',
  selected,
  onPress,
  testID,
}: {
  label: string;
  icon?: IconComponent;
  tone?: ChipTone;
  selected?: boolean;
  onPress?: () => void;
  testID?: string;
}) {
  const theme = useTheme();
  const colors = selected ? { fg: 'onAccent' as const, bg: 'accent' as const } : TONES[tone];
  const body = (
    <>
      {icon ? <Icon icon={icon} size={14} color={colors.fg} /> : null}
      <Text variant="captionStrong" color={colors.fg} numberOfLines={1}>
        {label}
      </Text>
    </>
  );
  const style = [styles.chip, { backgroundColor: theme[colors.bg] }];
  if (!onPress) {
    return (
      <View style={style} accessible accessibilityLabel={label}>
        {body}
      </View>
    );
  }
  return (
    <PressableScale
      testID={testID}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(selected) }}
      hitSlop={(MinTouch - 32) / 2}
      style={style}>
      {body}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Space.xs + 2,
    height: 32,
    paddingHorizontal: Space.md,
    borderRadius: Radius.chip,
  },
});

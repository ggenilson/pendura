import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { MinTouch, Space, type ThemeColor } from '@/constants/theme';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconComponent } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

/** A settings-style row inside a grouped card. */
export function ListRow({
  icon,
  iconColor = 'textMuted',
  title,
  subtitle,
  value,
  trailing,
  onPress,
  destructive,
  testID,
}: {
  icon?: IconComponent;
  iconColor?: ThemeColor;
  title: string;
  subtitle?: string;
  value?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  testID?: string;
}) {
  const theme = useTheme();
  const body = (
    <>
      {icon ? (
        <View style={[styles.iconWell, { backgroundColor: theme.surfaceRaised }]}>
          <Icon icon={icon} size={18} color={destructive ? 'danger' : iconColor} />
        </View>
      ) : null}
      <View style={styles.texts}>
        <Text variant="body" color={destructive ? 'danger' : 'text'} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textMuted" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="callout" color="textMuted" numberOfLines={1} style={styles.value}>
          {value}
        </Text>
      ) : null}
      {trailing}
      {onPress && !trailing ? <Icon icon={ChevronRight} size={18} color="textFaint" /> : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <PressableScale
      testID={testID}
      scaleTo={0.99}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}
      style={styles.row}>
      {body}
    </PressableScale>
  );
}

export function ListDivider({ inset = 60 }: { inset?: number }) {
  const theme = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, marginLeft: inset, backgroundColor: theme.border }} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    minHeight: MinTouch + 12,
    paddingVertical: Space.md,
    paddingHorizontal: Space.lg,
  },
  iconWell: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 1 },
  value: { maxWidth: '45%' },
});

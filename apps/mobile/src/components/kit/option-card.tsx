import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Radius, Space } from '@/constants/theme';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconComponent } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

/** A big selectable answer, for one-question-per-screen flows. */
export function OptionCard({
  title,
  body,
  icon,
  selected,
  onPress,
  testID,
}: {
  title: string;
  body?: string;
  icon?: IconComponent;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  const theme = useTheme();
  return (
    <PressableScale
      testID={testID}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityLabel={body ? `${title}. ${body}` : title}
      accessibilityState={{ selected }}
      scaleTo={0.985}
      style={[
        styles.card,
        {
          backgroundColor: selected ? theme.accentSoft : theme.surface,
          borderColor: selected ? theme.accent : theme.border,
        },
      ]}>
      {icon ? (
        <View style={[styles.iconWell, { backgroundColor: selected ? theme.accent : theme.surfaceRaised }]}>
          <Icon icon={icon} size={20} color={selected ? 'onAccent' : 'textMuted'} />
        </View>
      ) : null}
      <View style={styles.texts}>
        <Text variant="bodyStrong">{title}</Text>
        {body ? (
          <Text variant="callout" color="textMuted">
            {body}
          </Text>
        ) : null}
      </View>
      <View
        style={[
          styles.radio,
          { borderColor: selected ? theme.accent : theme.borderStrong, backgroundColor: selected ? theme.accent : 'transparent' },
        ]}>
        {selected ? <Icon icon={Check} size={14} color="onAccent" strokeWidth={3} /> : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.lg,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    minHeight: 72,
  },
  iconWell: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});

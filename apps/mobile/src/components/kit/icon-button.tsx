import { StyleSheet } from 'react-native';

import { MinTouch } from '@/constants/theme';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconComponent } from './icon';
import { PressableScale } from './pressable-scale';

/** A round icon-only button. Always labelled for screen readers (§6.9). */
export function IconButton({
  icon,
  label,
  onPress,
  size = MinTouch,
  variant = 'raised',
  testID,
}: {
  icon: IconComponent;
  label: string;
  onPress: () => void;
  size?: number;
  variant?: 'raised' | 'plain';
  testID?: string;
}) {
  const theme = useTheme();
  return (
    <PressableScale
      testID={testID}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={[
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        variant === 'raised' && { backgroundColor: theme.surfaceRaised, borderColor: theme.border, borderWidth: 1 },
      ]}>
      <Icon icon={icon} size={Math.round(size * 0.44)} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({ button: { alignItems: 'center', justifyContent: 'center' } });

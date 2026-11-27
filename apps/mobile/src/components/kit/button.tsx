import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Font, MinTouch, Radius, Space, TutorTouch } from '@/constants/theme';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconComponent } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'large' | 'medium' | 'small' | 'tutor';

const HEIGHT: Record<ButtonSize, number> = { large: 56, medium: 48, small: 36, tutor: 64 };

export function Button({
  label,
  onPress,
  icon,
  trailingIcon,
  variant = 'primary',
  size = 'large',
  loading,
  disabled,
  style,
  testID,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  icon?: IconComponent;
  trailingIcon?: IconComponent;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityHint?: string;
}) {
  const theme = useTheme();
  const palette = {
    primary: { bg: theme.accent, fg: theme.onAccent, border: 'transparent' },
    secondary: { bg: theme.surfaceRaised, fg: theme.text, border: theme.border },
    ghost: { bg: 'transparent', fg: theme.accentText, border: 'transparent' },
    danger: { bg: theme.dangerSoft, fg: theme.danger, border: 'transparent' },
  }[variant];
  const inactive = disabled || loading;
  const small = size === 'small';
  const iconSize = size === 'tutor' ? 24 : small ? 16 : 20;

  return (
    <PressableScale
      testID={testID}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(inactive), busy: Boolean(loading) }}
      style={[
        styles.base,
        {
          minHeight: Math.max(HEIGHT[size], small ? 36 : MinTouch),
          borderRadius: small ? Radius.chip : Radius.button,
          paddingHorizontal: small ? Space.lg : Space.xxl,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: disabled && !loading ? 0.4 : 1,
        },
        size === 'tutor' && { minHeight: TutorTouch + 8 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <Icon icon={icon} size={iconSize} tint={palette.fg} /> : null}
          <Text
            variant={small ? 'captionStrong' : 'bodyStrong'}
            numberOfLines={1}
            style={[{ color: palette.fg }, size === 'tutor' && styles.tutorLabel]}>
            {label}
          </Text>
          {trailingIcon ? (
            <View style={styles.trailing}>
              <Icon icon={trailingIcon} size={iconSize} tint={palette.fg} />
            </View>
          ) : null}
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  trailing: { marginLeft: Space.xxs },
  tutorLabel: { fontFamily: Font.semiBold, fontSize: 19, lineHeight: 26 },
});

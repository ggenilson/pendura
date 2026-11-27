import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Font, Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { MAX_FONT_SCALE, Text } from './text';

export function TextField({
  label,
  large,
  style,
  onFocus,
  onBlur,
  ...rest
}: TextInputProps & { label?: string; large?: boolean }) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      {label ? (
        <Text variant="captionStrong" color="textMuted">
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={theme.textFaint}
        selectionColor={theme.accent}
        cursorColor={theme.accent}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        accessibilityLabel={label ?? rest.placeholder}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          large && styles.large,
          {
            color: theme.text,
            backgroundColor: theme.surface,
            borderColor: focused ? theme.accent : theme.border,
          },
          style,
        ]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Space.sm },
  input: {
    minHeight: 56,
    borderRadius: Radius.button,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    paddingHorizontal: Space.lg,
    fontFamily: Font.regular,
    fontSize: 17,
  },
  large: { minHeight: 64, fontFamily: Font.display, fontSize: 24, letterSpacing: -0.4 },
});

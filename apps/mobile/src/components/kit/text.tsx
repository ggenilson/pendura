import { StyleSheet, Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { Font, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextVariant =
  | 'hero'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'number'
  | 'body'
  | 'bodyStrong'
  | 'callout'
  | 'calloutStrong'
  | 'caption'
  | 'captionStrong'
  | 'eyebrow';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  color?: ThemeColor;
  align?: 'left' | 'center' | 'right';
};

/** Dynamic Type is honoured up to 1.3x so layouts never break (§6.3). */
export const MAX_FONT_SCALE = 1.3;

export function Text({ variant = 'body', color = 'text', align, style, ...rest }: TextProps) {
  const theme = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      style={[styles[variant], { color: theme[color] }, align && { textAlign: align }, style]}
      {...rest}
    />
  );
}

export const textStyles = StyleSheet.create({
  hero: { fontFamily: Font.display, fontSize: 56, lineHeight: 60, letterSpacing: -2, fontVariant: ['tabular-nums'] },
  title1: { fontFamily: Font.display, fontSize: 34, lineHeight: 40, letterSpacing: -1 },
  title2: { fontFamily: Font.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.7 },
  title3: { fontFamily: Font.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  number: { fontFamily: Font.displayMedium, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, fontVariant: ['tabular-nums'] },
  body: { fontFamily: Font.regular, fontSize: 17, lineHeight: 24 },
  bodyStrong: { fontFamily: Font.semiBold, fontSize: 17, lineHeight: 24 },
  callout: { fontFamily: Font.regular, fontSize: 15, lineHeight: 21 },
  calloutStrong: { fontFamily: Font.semiBold, fontSize: 15, lineHeight: 21 },
  caption: { fontFamily: Font.regular, fontSize: 13, lineHeight: 18 },
  captionStrong: { fontFamily: Font.semiBold, fontSize: 13, lineHeight: 18 },
  eyebrow: { fontFamily: Font.semiBold, fontSize: 13, lineHeight: 16, letterSpacing: 1.2, textTransform: 'uppercase' },
});

const styles = textStyles;

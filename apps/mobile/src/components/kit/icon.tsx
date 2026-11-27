import type { LucideIcon } from 'lucide-react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type IconComponent = LucideIcon;

/**
 * Lucide, 2 px stroke, never emojis (§6.4). Decorative: hidden from screen readers — the
 * control that holds it carries the label.
 */
export function Icon({
  icon: Glyph,
  size = 20,
  color = 'text',
  tint,
  strokeWidth = 2,
}: {
  icon: IconComponent;
  size?: number;
  color?: ThemeColor;
  /** A raw colour, for surfaces outside the theme (Drive Mode). */
  tint?: string;
  strokeWidth?: number;
}) {
  const theme = useTheme();
  return (
    <Glyph
      size={size}
      color={tint ?? theme[color]}
      strokeWidth={strokeWidth}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    />
  );
}

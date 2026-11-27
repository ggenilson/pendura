import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

/**
 * The main card's very subtle amber glow (§6.4): a radial gradient at ~6% opacity, never a
 * flashy gradient. Fills its parent; put it first so content sits on top.
 */
export function Glow({
  color,
  opacity = 0.07,
  cx = '85%',
  cy = '0%',
  r = '90%',
}: {
  color?: string;
  opacity?: number;
  cx?: string;
  cy?: string;
  r?: string;
}) {
  const theme = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx={cx} cy={cy} r={r} gradientUnits="objectBoundingBox">
          <Stop offset="0" stopColor={color ?? theme.glow} stopOpacity={opacity} />
          <Stop offset="1" stopColor={color ?? theme.glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line, Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const START = 150;
const SWEEP = 240;

const polar = (c: number, r: number, deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return { x: c + r * Math.cos(rad), y: c + r * Math.sin(rad) };
};

const arc = (c: number, r: number, from: number, to: number) => {
  const a = polar(c, r, from);
  const b = polar(c, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y}`;
};

/**
 * The readiness dial: a 240° speedometer with tick marks and a needle that sweeps to the value.
 * Colour is never the only cue — the caller always shows the band in words too (§6.9).
 */
export function Gauge({
  value,
  color,
  size = 200,
  stroke = 10,
  delay = 250,
  children,
  accessibilityLabel,
}: {
  /** 0–100 */
  value: number;
  color: string;
  size?: number;
  stroke?: number;
  delay?: number;
  children?: ReactNode;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? value / 100 : 0);

  useEffect(() => {
    const target = Math.min(1, Math.max(0, value / 100));
    if (reduceMotion) progress.set(target);
    else progress.set(withDelay(delay, withTiming(target, { duration: 1300, easing: Easing.out(Easing.cubic) })));
  }, [value, delay, reduceMotion, progress]);

  const c = size / 2;
  const r = c - stroke / 2 - 14;
  const length = (SWEEP / 360) * 2 * Math.PI * r;
  const track = arc(c, r, START, START + SWEEP);

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - progress.get()),
  }));
  const needleStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${START + SWEEP * progress.get() + 90}deg` }],
  }));

  const ticks = Array.from({ length: 21 }, (_, i) => {
    const deg = START + (SWEEP * i) / 20;
    const major = i % 5 === 0;
    const outer = polar(c, c - 2, deg);
    const inner = polar(c, c - (major ? 11 : 7), deg);
    return { key: i, major, outer, inner };
  });

  return (
    <View
      style={{ width: size, height: size * 0.86 }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value) }}>
      <Svg width={size} height={size}>
        {ticks.map((tick) => (
          <Line
            key={tick.key}
            x1={tick.inner.x}
            y1={tick.inner.y}
            x2={tick.outer.x}
            y2={tick.outer.y}
            stroke={tick.major ? theme.textFaint : theme.border}
            strokeWidth={tick.major ? 2 : 1.5}
            strokeLinecap="round"
          />
        ))}
        <Path d={track} stroke={theme.border} strokeWidth={stroke} strokeLinecap="round" fill="none" />
        <AnimatedPath
          d={track}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={[length, length]}
          animatedProps={arcProps}
        />
      </Svg>
      <Animated.View style={[styles.needleWrap, { width: size, height: size }, needleStyle]} pointerEvents="none">
        <View style={[styles.needle, { height: r * 0.62, top: c - r * 0.62, left: c - 1.5, backgroundColor: theme.text }]} />
      </Animated.View>
      <View
        style={[styles.hub, { top: c - 6, left: c - 6, backgroundColor: theme.surface, borderColor: theme.text }]}
        pointerEvents="none"
      />
      <View style={[styles.content, { top: c + r * 0.38 }]} pointerEvents="none">
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  needleWrap: { position: 'absolute', top: 0, left: 0 },
  needle: { position: 'absolute', width: 3, borderRadius: 2, opacity: 0.9 },
  hub: { position: 'absolute', width: 12, height: 12, borderRadius: 6, borderWidth: 2.5 },
  content: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});

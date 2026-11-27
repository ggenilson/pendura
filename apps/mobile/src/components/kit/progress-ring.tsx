import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/**
 * A ring that fills when it appears (§6.5). With `segments`, it is split like a dial: the plan's
 * 8 stages, each filling in turn.
 */
export function ProgressRing({
  progress,
  size = 168,
  stroke = 12,
  segments = 1,
  color,
  trackColor,
  delay = 150,
  children,
  accessibilityLabel,
}: {
  /** 0–1 */
  progress: number;
  size?: number;
  stroke?: number;
  segments?: number;
  color?: string;
  trackColor?: string;
  delay?: number;
  children?: ReactNode;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const value = useSharedValue(reduceMotion ? progress : 0);

  useEffect(() => {
    const target = Math.min(1, Math.max(0, progress));
    if (reduceMotion) value.set(target);
    else value.set(withDelay(delay, withTiming(target, { duration: 1100, easing: Easing.out(Easing.cubic) })));
  }, [progress, delay, reduceMotion, value]);

  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  // Gaps between segments, in degrees; round caps eat into them, so leave room.
  const gapDeg = segments > 1 ? (stroke / circumference) * 360 + 5 : 0;
  const segmentDeg = 360 / segments - gapDeg;
  const segmentLength = (segmentDeg / 360) * circumference;

  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
      <Svg width={size} height={size}>
        {Array.from({ length: segments }, (_, index) => {
          const rotation = -90 + index * (360 / segments) + gapDeg / 2;
          return (
            <Segment
              key={index}
              index={index}
              segments={segments}
              value={value}
              cx={size / 2}
              radius={radius}
              stroke={stroke}
              length={segmentLength}
              circumference={circumference}
              rotation={rotation}
              color={color ?? theme.accent}
              track={trackColor ?? theme.border}
            />
          );
        })}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
        {children}
      </View>
    </View>
  );
}

function Segment({
  index,
  segments,
  value,
  cx,
  radius,
  stroke,
  length,
  circumference,
  rotation,
  color,
  track,
}: {
  index: number;
  segments: number;
  value: SharedValue<number>;
  cx: number;
  radius: number;
  stroke: number;
  length: number;
  circumference: number;
  rotation: number;
  color: string;
  track: string;
}) {
  const animatedProps = useAnimatedProps(() => {
    const fill = Math.min(1, Math.max(0, value.get() * segments - index));
    return {
      strokeDasharray: [fill * length, circumference],
      strokeOpacity: fill > 0.001 ? 1 : 0,
    };
  });
  const transform = `rotate(${rotation} ${cx} ${cx})`;
  return (
    <>
      <Circle
        cx={cx}
        cy={cx}
        r={radius}
        stroke={track}
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={[length, circumference]}
        transform={transform}
      />
      <AnimatedCircle
        cx={cx}
        cy={cx}
        r={radius}
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
        animatedProps={animatedProps}
        transform={transform}
      />
    </>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });

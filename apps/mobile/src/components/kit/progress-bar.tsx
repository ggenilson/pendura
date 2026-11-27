import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { Spring } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ProgressBar({ progress, color, height = 6 }: { progress: number; color?: string; height?: number }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const value = useSharedValue(0);
  useEffect(() => {
    const target = Math.min(1, Math.max(0, progress));
    value.set(reduceMotion ? target : withSpring(target, Spring));
  }, [progress, reduceMotion, value]);
  const fill = useAnimatedStyle(() => ({ width: `${value.get() * 100}%` }));
  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: theme.surfaceRaised }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
      <Animated.View style={[styles.fill, { borderRadius: height / 2, backgroundColor: color ?? theme.accent }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden' },
  fill: { height: '100%' },
});

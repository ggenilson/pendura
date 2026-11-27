import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

const COUNT = 36;

/** Deterministic pseudo-random (mulberry32), so rendering stays pure. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Piece {
  angle: number;
  speed: number;
  spin: number;
  size: number;
  color: string;
  round: boolean;
}

/**
 * Subtle amber/teal confetti for completing a stage (§6.5). Plays once when `play` turns true;
 * nothing under Reduce Motion.
 */
export function Confetti({ play, originY = 0.35 }: { play: boolean; originY?: number }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const progress = useSharedValue(0);

  const pieces = useMemo<Piece[]>(() => {
    const colors = [theme.accent, theme.success, theme.accent, theme.text];
    const random = seeded(7);
    return Array.from({ length: COUNT }, (_, i) => ({
      angle: -Math.PI / 2 + (random() - 0.5) * Math.PI * 1.3,
      speed: 260 + random() * 320,
      spin: (random() - 0.5) * 900,
      size: 5 + random() * 6,
      color: colors[i % colors.length],
      round: i % 3 === 0,
    }));
  }, [theme.accent, theme.success, theme.text]);

  useEffect(() => {
    if (!play || reduceMotion) return;
    progress.set(0);
    progress.set(withTiming(1, { duration: 1700, easing: Easing.out(Easing.quad) }));
  }, [play, reduceMotion, progress]);

  if (!play || reduceMotion) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map((piece, index) => (
        <Particle key={index} piece={piece} progress={progress} x={width / 2} y={height * originY} />
      ))}
    </View>
  );
}

function Particle({ piece, progress, x, y }: { piece: Piece; progress: SharedValue<number>; x: number; y: number }) {
  const style = useAnimatedStyle(() => {
    const t = progress.get();
    const time = t * 1.7;
    const dx = Math.cos(piece.angle) * piece.speed * time;
    const dy = Math.sin(piece.angle) * piece.speed * time + 520 * time * time;
    return {
      opacity: t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25,
      transform: [{ translateX: x + dx }, { translateY: y + dy }, { rotate: `${piece.spin * t}deg` }],
    };
  });
  return (
    <Animated.View
      style={[
        styles.piece,
        {
          width: piece.size,
          height: piece.round ? piece.size : piece.size * 1.8,
          borderRadius: piece.round ? piece.size / 2 : 1.5,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({ piece: { position: 'absolute', left: 0, top: 0 } });

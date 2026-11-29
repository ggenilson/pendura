import type { LatLng } from '@pendura/shared';
import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';
import type { SessionError } from '@/models/session';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedG = Animated.createAnimatedComponent(G);

const PAD = 28;

interface Projected {
  d: string;
  length: number;
  start: { x: number; y: number } | null;
  end: { x: number; y: number } | null;
  project: (p: LatLng) => { x: number; y: number };
}

/** Equirectangular projection into the box, keeping the path's aspect ratio. */
function projectPath(path: LatLng[], width: number, height: number, extra: LatLng[] = []): Projected {
  const all = [...path, ...extra];
  if (all.length === 0) return { d: '', length: 0, start: null, end: null, project: () => ({ x: width / 2, y: height / 2 }) };
  const lat0 = all.reduce((s, p) => s + p.latitude, 0) / all.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const xs = all.map((p) => p.longitude * k);
  const ys = all.map((p) => -p.latitude);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1e-6);
  const spanY = Math.max(maxY - minY, 1e-6);
  const scale = Math.min((width - PAD * 2) / spanX, (height - PAD * 2) / spanY);
  const offX = (width - spanX * scale) / 2;
  const offY = (height - spanY * scale) / 2;
  const project = (p: LatLng) => ({
    x: offX + (p.longitude * k - minX) * scale,
    y: offY + (-p.latitude - minY) * scale,
  });
  const points = path.map(project);
  let length = 0;
  for (let i = 1; i < points.length; i += 1) {
    length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return { d, length, start: points[0] ?? null, end: points[points.length - 1] ?? null, project };
}

const toD = (path: LatLng[], project: Projected['project']) =>
  path
    .map(project)
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

/**
 * The session's path drawing itself in 1.2 s (§6.5) on a stylised night map, with the mistakes
 * where they happened. Works offline: no tiles needed.
 */
export function RouteTrace({
  path,
  errors = [],
  planned,
  width,
  height = 220,
}: {
  path: LatLng[];
  errors?: SessionError[];
  /** The practice route that was picked, drawn dashed underneath, with its critical points. */
  planned?: { path: LatLng[]; points: (LatLng & { id: string; reached: boolean })[] };
  width: number;
  height?: number;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  const projected = useMemo(
    () => projectPath(path, width, height, planned ? [...planned.path, ...planned.points] : []),
    [path, width, height, planned],
  );
  const plannedD = useMemo(() => (planned ? toD(planned.path, projected.project) : ''), [planned, projected]);

  useEffect(() => {
    if (reduceMotion) return;
    progress.set(0);
    progress.set(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.cubic) }));
  }, [projected, reduceMotion, progress]);

  const pathProps = useAnimatedProps(() => ({ strokeDashoffset: projected.length * (1 - progress.get()) }));
  const markersProps = useAnimatedProps(() => ({ opacity: Math.max(0, (progress.get() - 0.85) / 0.15) }));

  const grid = 28;
  return (
    <View style={[styles.box, { width, height, backgroundColor: theme.surfaceSunken }]}>
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="traceGlow" cx="50%" cy="50%" r="60%">
            <Stop offset="0" stopColor={theme.accent} stopOpacity={0.08} />
            <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#traceGlow)" />
        {Array.from({ length: Math.ceil(width / grid) }, (_, i) => (
          <Line key={`v${i}`} x1={i * grid} y1={0} x2={i * grid} y2={height} stroke={theme.lane} strokeWidth={1} />
        ))}
        {Array.from({ length: Math.ceil(height / grid) }, (_, i) => (
          <Line key={`h${i}`} x1={0} y1={i * grid} x2={width} y2={i * grid} stroke={theme.lane} strokeWidth={1} />
        ))}
        {plannedD ? (
          <Path d={plannedD} stroke={theme.textFaint} strokeWidth={3} strokeDasharray={[6, 6]} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        ) : null}
        {planned?.points.map((pt) => {
          const p = projected.project(pt);
          return (
            <Circle
              key={pt.id}
              cx={p.x}
              cy={p.y}
              r={6}
              fill={pt.reached ? theme.text : theme.surfaceSunken}
              stroke={pt.reached ? theme.bg : theme.textMuted}
              strokeWidth={2}
            />
          );
        })}
        {projected.d ? (
          <>
            <Path d={projected.d} stroke={theme.bg} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.7} />
            <AnimatedPath
              d={projected.d}
              stroke={theme.accent}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeDasharray={[projected.length, projected.length]}
              animatedProps={pathProps}
            />
          </>
        ) : null}
        {projected.start ? (
          <Circle cx={projected.start.x} cy={projected.start.y} r={6} fill={theme.success} stroke={theme.bg} strokeWidth={2} />
        ) : null}
        <AnimatedG animatedProps={markersProps}>
          {projected.end ? (
            <Circle cx={projected.end.x} cy={projected.end.y} r={7} fill={theme.accent} stroke={theme.bg} strokeWidth={2.5} />
          ) : null}
          {errors
            .filter((e) => e.location)
            .map((e) => {
              const p = projected.project(e.location!);
              const color = e.severity === 'serious' ? theme.danger : theme.warning;
              return (
                <G key={e.id}>
                  <Circle cx={p.x} cy={p.y} r={11} fill={color} opacity={0.18} />
                  <Circle cx={p.x} cy={p.y} r={5} fill={color} stroke={theme.bg} strokeWidth={1.5} />
                </G>
              );
            })}
        </AnimatedG>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ box: { borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden' } });

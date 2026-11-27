import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedG = Animated.createAnimatedComponent(G);

/*
 * Geometry. A four-arm roundabout seen from above. Portugal drives on the right, so the car
 * enters from the bottom in the right-hand lane, circulates anticlockwise and leaves at the top.
 */
const W = 320;
const H = 300;
const CX = 160;
const CY = 150;
const LANE_R = 52;
const RING_W = 36;
const ISLAND_R = 30;
const ROAD_W = 40;
const LANE_X = CX + 9;
const ARC_DY = Math.sqrt(LANE_R ** 2 - 9 ** 2);
const ENTRY_Y = CY + ARC_DY;
const EXIT_Y = CY - ARC_DY;
const THETA_IN = Math.atan2(ARC_DY, 9);
const THETA_OUT = -THETA_IN;

const TRAIL = `M ${LANE_X} ${H} L ${LANE_X} ${ENTRY_Y} A ${LANE_R} ${LANE_R} 0 0 0 ${LANE_X} ${EXIT_Y} L ${LANE_X} 0`;
const ENTRY_LEN = H - ENTRY_Y;
const ARC_LEN = LANE_R * (THETA_IN - THETA_OUT);
const EXIT_LEN = EXIT_Y;
const TRAIL_LEN = ENTRY_LEN + ARC_LEN + EXIT_LEN;

/** Position along the trail for t in 0–1 (runs on the UI thread). */
function pointAt(t: number) {
  'worklet';
  const d = t * TRAIL_LEN;
  if (d <= ENTRY_LEN) return { x: LANE_X, y: H - d };
  if (d <= ENTRY_LEN + ARC_LEN) {
    const theta = THETA_IN - (d - ENTRY_LEN) / LANE_R;
    return { x: CX + LANE_R * Math.cos(theta), y: CY + LANE_R * Math.sin(theta) };
  }
  return { x: LANE_X, y: EXIT_Y - (d - ENTRY_LEN - ARC_LEN) };
}

/**
 * The welcome animation (§4.1): line-style roads draw in, then an amber car leaves a trail as it
 * goes round the roundabout and out. Loops gently; static under Reduce Motion.
 */
export function RoundaboutHero({ size = W }: { size?: number }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const roads = useSharedValue(reduceMotion ? 1 : 0);
  const drive = useSharedValue(reduceMotion ? 0.82 : 0);

  useEffect(() => {
    if (reduceMotion) return;
    roads.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    drive.set(
      withDelay(
        700,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.quad) }),
            withTiming(1, { duration: 700 }),
            withTiming(0, { duration: 0 }),
          ),
          -1,
        ),
      ),
    );
  }, [reduceMotion, roads, drive]);

  const roadsProps = useAnimatedProps(() => ({ opacity: roads.get() }));
  const trailProps = useAnimatedProps(() => ({
    strokeDashoffset: TRAIL_LEN * (1 - drive.get()),
    strokeOpacity: drive.get() > 0.995 ? 0.35 : 1,
  }));
  const carProps = useAnimatedProps(() => {
    const p = pointAt(drive.get());
    return { cx: p.x, cy: p.y };
  });
  const glowProps = useAnimatedProps(() => {
    const p = pointAt(drive.get());
    return { cx: p.x, cy: p.y };
  });

  const scale = size / W;
  const road = theme.surfaceRaised;
  const edge = theme.border;

  return (
    <View style={{ width: size, height: H * scale }} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={H * scale} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <RadialGradient id="carGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={theme.accent} stopOpacity={0.55} />
            <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="ambient" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={theme.accent} stopOpacity={0.09} />
            <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={CX} cy={CY} r={150} fill="url(#ambient)" />
        <AnimatedG animatedProps={roadsProps}>
          {/* Four arms */}
          <Rect x={CX - ROAD_W / 2} y={CY + 40} width={ROAD_W} height={H} fill={road} />
          <Rect x={CX - ROAD_W / 2} y={-10} width={ROAD_W} height={CY - 40 + 10} fill={road} />
          <Rect x={-10} y={CY - ROAD_W / 2} width={CX - 40 + 10} height={ROAD_W} fill={road} />
          <Rect x={CX + 40} y={CY - ROAD_W / 2} width={W} height={ROAD_W} fill={road} />
          {/* Ring and island */}
          <Circle cx={CX} cy={CY} r={LANE_R} stroke={road} strokeWidth={RING_W} fill="none" />
          <Circle cx={CX} cy={CY} r={LANE_R + RING_W / 2} stroke={edge} strokeWidth={1} fill="none" />
          <Circle cx={CX} cy={CY} r={ISLAND_R} fill={theme.surface} stroke={edge} strokeWidth={1} />
          <Circle cx={CX} cy={CY} r={ISLAND_R - 10} fill="none" stroke={theme.lane} strokeWidth={1} strokeDasharray={[2, 5]} />
          {/* Lane markings */}
          <Line x1={CX} y1={H} x2={CX} y2={CY + 74} stroke={theme.textFaint} strokeWidth={1.5} strokeDasharray={[8, 9]} />
          <Line x1={CX} y1={0} x2={CX} y2={CY - 74} stroke={theme.textFaint} strokeWidth={1.5} strokeDasharray={[8, 9]} />
          <Line x1={0} y1={CY} x2={CX - 74} y2={CY} stroke={theme.textFaint} strokeWidth={1.5} strokeDasharray={[8, 9]} />
          <Line x1={W} y1={CY} x2={CX + 74} y2={CY} stroke={theme.textFaint} strokeWidth={1.5} strokeDasharray={[8, 9]} />
          {/* Give-way lines at each entry */}
          <Line x1={CX} y1={CY + 72} x2={CX + ROAD_W / 2} y2={CY + 72} stroke={theme.textMuted} strokeWidth={2} strokeDasharray={[4, 3]} />
          <Line x1={CX - ROAD_W / 2} y1={CY - 72} x2={CX} y2={CY - 72} stroke={theme.textMuted} strokeWidth={2} strokeDasharray={[4, 3]} />
          <Line x1={CX - 72} y1={CY} x2={CX - 72} y2={CY + ROAD_W / 2} stroke={theme.textMuted} strokeWidth={2} strokeDasharray={[4, 3]} />
          <Line x1={CX + 72} y1={CY - ROAD_W / 2} x2={CX + 72} y2={CY} stroke={theme.textMuted} strokeWidth={2} strokeDasharray={[4, 3]} />
        </AnimatedG>
        {/* The route the car leaves behind */}
        <AnimatedPath
          d={TRAIL}
          stroke={theme.accent}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          strokeDasharray={[TRAIL_LEN, TRAIL_LEN]}
          animatedProps={trailProps}
        />
        <AnimatedCircle r={22} fill="url(#carGlow)" animatedProps={glowProps} />
        <AnimatedCircle r={6.5} fill={theme.accent} stroke={theme.bg} strokeWidth={2} animatedProps={carProps} />
      </Svg>
    </View>
  );
}


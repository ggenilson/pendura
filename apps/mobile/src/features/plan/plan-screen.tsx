import { router } from 'expo-router';
import { Check, Lock, Sparkles } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Card, ErrorState, Icon, LoadingState, ProgressBar, Screen, Text } from '@/components/kit';
import { Font, Space } from '@/constants/theme';
import { stages, type Stage } from '@/content/stages';
import { stageStatus, type StageStatus } from '@/features/plan/stage-status';
import { useDashboard } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';
import type { Dashboard } from '@/models/dashboard';

const NODE = 40;

/** The 8 stages as a road: a dashed centre line joining each stop (§4.3). */
export default function PlanScreen() {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useDashboard();
  return (
    <Screen tabBar testID="plan">
      <View style={styles.head}>
        <Text variant="title1" accessibilityRole="header">
          {t('plan.title')}
        </Text>
        <Text color="textMuted">{t('plan.subtitle')}</Text>
        <View style={styles.draft}>
          <Icon icon={Sparkles} size={14} color="textFaint" />
          <Text variant="caption" color="textFaint" style={styles.flex}>
            {t('plan.draftNotice')}
          </Text>
        </View>
      </View>
      {isPending ? (
        <LoadingState />
      ) : isError || !data ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <View>
          {stages().map((stage, index, all) => (
            <Animated.View key={stage.id} entering={FadeInDown.delay(index * 55).duration(380)}>
              <StageStop stage={stage} data={data} last={index === all.length - 1} />
            </Animated.View>
          ))}
        </View>
      )}
    </Screen>
  );
}

function StageStop({ stage, data, last }: { stage: Stage; data: Dashboard; last: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const status = stageStatus(data, stage.id);
  const done = data.progress.find((p) => p.stage === stage.id)?.sessionsDone ?? 0;
  const locked = status === 'locked';

  return (
    <View style={styles.stop}>
      <View style={styles.rail}>
        <Node status={status} number={stage.id} />
        {!last ? (
          <View style={styles.lane}>
            {Array.from({ length: 7 }, (_, i) => (
              <View
                key={i}
                style={[styles.dash, { backgroundColor: status === 'done' ? theme.success : theme.border }]}
              />
            ))}
          </View>
        ) : null}
      </View>
      <Card
        testID={`stage-${stage.id}`}
        style={[styles.card, locked && styles.lockedCard]}
        glow={status === 'current'}
        onPress={() => router.push({ pathname: '/plan/[stageId]', params: { stageId: String(stage.id) } })}
        accessibilityLabel={`${t('stage.eyebrow', { n: stage.id })}: ${stage.title}. ${status === 'done' ? t('plan.done') : locked ? t('plan.locked') : t('plan.current')}`}>
        <View style={styles.cardHead}>
          <Text variant="eyebrow" color={status === 'current' ? 'accentText' : status === 'done' ? 'success' : 'textMuted'}>
            {status === 'current' ? t('plan.current') : status === 'done' ? t('plan.done') : locked ? t('plan.locked') : t('stage.eyebrow', { n: stage.id })}
          </Text>
          {!stage.free ? <Text variant="caption" color="textFaint">{t('plan.premium')}</Text> : null}
        </View>
        <Text variant="title3" color={locked ? 'textMuted' : 'text'}>
          {stage.title}
        </Text>
        <Text variant="callout" color="textMuted" numberOfLines={2}>
          {stage.focus}
        </Text>
        {status === 'current' || status === 'open' ? (
          <View style={styles.sessions}>
            <ProgressBar progress={done / stage.sessions} height={4} />
            <Text variant="caption" color="textMuted">
              {t('plan.sessionsDone', { done: Math.min(done, stage.sessions), total: stage.sessions })}
            </Text>
          </View>
        ) : null}
      </Card>
    </View>
  );
}

function Node({ status, number }: { status: StageStatus; number: number }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (status === 'current' && !reduceMotion) pulse.set(withRepeat(withTiming(1, { duration: 1600 }), -1, false));
  }, [status, reduceMotion, pulse]);
  const halo = useAnimatedStyle(() => ({
    opacity: 0.45 * (1 - pulse.get()),
    transform: [{ scale: 1 + pulse.get() * 0.7 }],
  }));

  const palette = {
    done: { bg: theme.success, fg: theme.onAccent, border: theme.success },
    current: { bg: theme.accent, fg: theme.onAccent, border: theme.accent },
    open: { bg: theme.surfaceRaised, fg: theme.text, border: theme.accent },
    locked: { bg: theme.surface, fg: theme.textFaint, border: theme.border },
  }[status];

  return (
    <View style={styles.nodeWrap}>
      {status === 'current' ? <Animated.View style={[styles.halo, { backgroundColor: theme.accent }, halo]} /> : null}
      <View style={[styles.node, { backgroundColor: palette.bg, borderColor: palette.border }]}>
        {status === 'done' ? (
          <Icon icon={Check} size={20} tint={palette.fg} strokeWidth={3} />
        ) : status === 'locked' ? (
          <Icon icon={Lock} size={16} tint={palette.fg} />
        ) : (
          <Text style={[styles.nodeText, { color: palette.fg }]}>{number}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { gap: Space.sm },
  flex: { flex: 1 },
  draft: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  stop: { flexDirection: 'row', gap: Space.lg },
  rail: { width: NODE, alignItems: 'center' },
  lane: { flex: 1, alignItems: 'center', justifyContent: 'space-evenly', paddingVertical: Space.xs },
  dash: { width: 3, height: 10, borderRadius: 2 },
  card: { flex: 1, marginBottom: Space.lg, gap: Space.xs },
  lockedCard: { opacity: 0.72 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Space.xxs },
  sessions: { gap: Space.xs, marginTop: Space.md },
  nodeWrap: { width: NODE, height: NODE, alignItems: 'center', justifyContent: 'center', marginTop: Space.lg },
  halo: { position: 'absolute', width: NODE, height: NODE, borderRadius: NODE / 2 },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  nodeText: { fontFamily: Font.display, fontSize: 17, lineHeight: 22 },
});

import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { errorsNearPoints, reachedPoints } from '@pendura/shared';
import { Check, Circle, CircleAlert, CircleCheck, Clock, Gauge as GaugeIcon, House, MapPinned, Route } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AnimatedNumber,
  Button,
  Card,
  Chip,
  EmptyState,
  Icon,
  LoadingState,
  PressableScale,
  Text,
  TextField,
  type IconComponent,
} from '@/components/kit';
import { Gutter, Space, TutorTouch } from '@/constants/theme';
import { stageById } from '@/content/stages';
import { RouteTrace } from '@/features/session/route-trace';
import { useExamCenter, useLearner, useRefreshAll, useSessionDetail } from '@/hooks/use-data';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration, formatKm, formatShortDate } from '@/lib/format';
import type { CriticalPoint, TrainingRoute } from '@/models/exam-center';
import type { SessionDetail, TutorRating } from '@/models/session';
import { sessionRepository } from '@/repositories/session-repository';

/** After the session (§4.5, §6.8): animated path, totals, mistakes, and the tutor's 10-second review. */
export default function SummaryScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id, review } = useLocalSearchParams<{ id: string; review?: string }>();
  const { data, isPending } = useSessionDetail(id);
  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      {isPending ? (
        <LoadingState />
      ) : !data ? (
        <EmptyState icon={CircleAlert} title={t('errors.notFound')} />
      ) : (
        <Summary session={data} reviewing={review === '1'} />
      )}
    </View>
  );
}

function Summary({ session, reviewing }: { session: SessionDetail; reviewing: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const refreshAll = useRefreshAll();
  const [rating, setRating] = useState<Partial<TutorRating>>(session.rating ?? {});
  const [notes, setNotes] = useState(session.notes ?? '');
  const stage = stageById(session.stage);
  const minor = session.errors.filter((e) => e.severity === 'minor').length;
  const serious = session.errors.length - minor;
  const complete = rating.calm && rating.control && rating.attention;
  const routeReport = useRouteReport(session);

  const save = useMutation({
    mutationFn: () => sessionRepository.rate(session.id, rating as TutorRating, notes),
    onSuccess: async () => {
      haptics.success();
      await refreshAll();
      router.dismissTo('/(tabs)');
    },
  });

  const byCategory = Object.entries(
    session.errors.reduce<Record<string, { minor: number; serious: number }>>((acc, e) => {
      acc[e.category] ??= { minor: 0, serious: 0 };
      acc[e.category][e.severity] += 1;
      return acc;
    }, {}),
  );

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={[styles.content, { paddingTop: insets.top + Space.lg, paddingBottom: insets.bottom + Space.xxl }]}
      keyboardShouldPersistTaps="handled"
      bottomOffset={40}
      showsVerticalScrollIndicator={false}>
      <View style={styles.head}>
        <Animated.View entering={ZoomIn.springify().damping(14)} style={[styles.check, { backgroundColor: theme.surfaceRaised }]}>
          <Icon icon={Check} size={28} color="text" strokeWidth={3} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.headText}>
          <Text variant="eyebrow" color="textMuted">
            {formatShortDate(session.startedAt)} · {t('session.stage')} {session.stage}
            {stage ? ` · ${stage.title}` : ''}
          </Text>
          <Text variant="title1" accessibilityRole="header">
            {reviewing ? (stage?.title ?? t('session.summaryTitle')) : t('session.summaryTitle')}
          </Text>
        </Animated.View>
      </View>

      <Animated.View entering={FadeInDown.delay(160).duration(400)}>
        {session.path.length > 1 ? (
          <RouteTrace
            path={session.path}
            errors={session.errors}
            planned={routeReport?.planned}
            width={width - Gutter * 2}
            height={240}
          />
        ) : (
          <Card>
            <View style={styles.noPath}>
              <Icon icon={MapPinned} color="textFaint" />
              <Text variant="callout" color="textMuted">
                {t('session.noPath')}
              </Text>
            </View>
          </Card>
        )}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(220).duration(400)} style={styles.grid}>
        <Metric icon={Route} label={t('session.distance')} value={session.distanceM / 1000} unit={t('common.km')} format={formatKm} />
        <Metric icon={Clock} label={t('session.duration')} value={session.durationS} format={formatDuration} />
        <Metric icon={GaugeIcon} label={t('session.avgSpeed')} value={session.avgSpeedKmh} unit={t('common.kmh')} />
        <Metric icon={CircleAlert} label={t('session.errors')} value={session.errors.length} tone={serious ? 'danger' : undefined} />
      </Animated.View>

      {routeReport ? (
        <Animated.View entering={FadeInDown.delay(250).duration(400)}>
          <RouteCard report={routeReport} />
        </Animated.View>
      ) : null}

      {byCategory.length ? (
        <Animated.View entering={FadeInDown.delay(280).duration(400)}>
          <Card>
            <View style={styles.errorList}>
              {byCategory.map(([category, counts]) => (
                <View key={category} style={styles.errorRow}>
                  <Text variant="callout" style={styles.flex}>
                    {t(`categories.${category as 'mirrors'}`)}
                  </Text>
                  {counts.minor ? <Chip label={t('session.minorCount', { count: counts.minor })} /> : null}
                  {counts.serious ? <Chip tone="danger" label={t('session.seriousCount', { count: counts.serious })} /> : null}
                </View>
              ))}
            </View>
          </Card>
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInDown.delay(340).duration(400)}>
        <Card>
          <Text variant="title3">{t('session.rateTitle')}</Text>
          <Text variant="callout" color="textMuted">
            {t('session.rateBody')}
          </Text>
          <View style={styles.questions}>
            {(['calm', 'control', 'attention'] as const).map((key) => (
              <RatingScale
                key={key}
                testID={`rate-${key}`}
                label={t(`session.rate.${key}`)}
                value={rating[key] ?? 0}
                onChange={(value) => setRating((r) => ({ ...r, [key]: value }))}
              />
            ))}
          </View>
          <TextField
            label={t('session.notes')}
            placeholder={t('session.notesPlaceholder')}
            value={notes}
            onChangeText={setNotes}
            multiline
            style={styles.notes}
          />
        </Card>
      </Animated.View>

      <View style={styles.actions}>
        <Button
          testID="summary-save"
          label={t('session.saveReview')}
          disabled={!complete}
          loading={save.isPending}
          onPress={() => save.mutate()}
        />
        <Button label={t('session.backHome')} icon={House} variant="ghost" onPress={() => router.dismissTo('/(tabs)')} />
      </View>
    </KeyboardAwareScrollView>
  );
}

interface RouteReport {
  route: TrainingRoute;
  points: { point: CriticalPoint; reached: boolean; errors: number }[];
  planned: { path: TrainingRoute['path']; points: (CriticalPoint & { reached: boolean })[] };
}

/** For a session driven on a practice route: which critical points it went through, and the mistakes at each. */
function useRouteReport(session: SessionDetail): RouteReport | null {
  const { data: learner } = useLearner();
  const center = useExamCenter(learner?.examCenterId);
  return useMemo(() => {
    const route = session.routeId ? center?.routes.find((r) => r.id === session.routeId) : undefined;
    if (!route || !center) return null;
    const byId = new Map(center.points.map((p) => [p.id, p]));
    const ordered = route.pointIds.map((id) => byId.get(id)).filter((p): p is CriticalPoint => Boolean(p));
    const reached = reachedPoints(session.path, ordered);
    const near = errorsNearPoints(
      session.errors.flatMap((e) => (e.location ? [e.location] : [])),
      ordered,
    );
    return {
      route,
      points: ordered.map((point) => ({ point, reached: reached.has(point.id), errors: near.get(point.id) ?? 0 })),
      planned: { path: route.path, points: ordered.map((p) => ({ ...p, reached: reached.has(p.id) })) },
    };
  }, [session, center]);
}

function RouteCard({ report }: { report: RouteReport }) {
  const { t } = useTranslation();
  const done = report.points.filter((p) => p.reached).length;
  return (
    <Card testID="summary-route">
      <Text variant="title3">{report.route.name}</Text>
      <Text variant="callout" color="textMuted">
        {t('session.routePoints', { done, total: report.points.length })}
      </Text>
      <View style={styles.routePoints}>
        {report.points.map(({ point, reached, errors }) => (
          <View key={point.id} style={styles.routePoint}>
            <Icon icon={reached ? CircleCheck : Circle} size={20} color={reached ? 'text' : 'textFaint'} />
            <View style={styles.flex}>
              <Text variant="callout" numberOfLines={1}>
                {point.name}
              </Text>
              <Text variant="caption" color="textMuted">
                {t(`map.types.${point.type}`)}
                {reached ? '' : ` · ${t('session.pointMissed')}`}
              </Text>
            </View>
            {errors ? <Chip label={t('session.errorsHere', { count: errors })} /> : null}
          </View>
        ))}
      </View>
    </Card>
  );
}

function Metric({
  icon,
  label,
  value,
  unit,
  format,
  tone,
}: {
  icon: IconComponent;
  label: string;
  value: number;
  unit?: string;
  format?: (n: number) => string;
  tone?: 'danger' | 'warning';
}) {
  return (
    <Card style={styles.metric}>
      <Icon icon={icon} size={18} color={tone ?? 'textMuted'} />
      <View style={styles.metricValue}>
        <AnimatedNumber value={value} format={format} variant="title2" color={tone ?? 'text'} delay={300} />
        {unit ? (
          <Text variant="caption" color="textMuted">
            {unit}
          </Text>
        ) : null}
      </View>
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
    </Card>
  );
}

/** 1–5 as rising bars (like signal strength), never emojis (§4.5). Tutor-sized targets. */
function RatingScale({
  label,
  value,
  onChange,
  testID,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  testID?: string;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={styles.scaleBlock} accessibilityRole="adjustable" accessibilityLabel={label}>
      <View style={styles.scaleHead}>
        <Text variant="bodyStrong">{label}</Text>
        <Text variant="captionStrong" color={value ? 'text' : 'textFaint'}>
          {value ? t('session.rateScale', { value }) : '–'}
        </Text>
      </View>
      <View style={styles.scale}>
        {[1, 2, 3, 4, 5].map((n) => {
          const active = n <= value;
          return (
            <PressableScale
              key={n}
              testID={`${testID}-${n}`}
              onPress={() => {
                haptics.select();
                onChange(n);
              }}
              accessibilityRole="radio"
              accessibilityLabel={t('session.rateScale', { value: n })}
              accessibilityState={{ selected: n === value }}
              style={styles.scaleTap}>
              <View
                style={[
                  styles.bar,
                  { height: 14 + n * 7, backgroundColor: active ? theme.text : theme.surfaceRaised, borderColor: active ? theme.text : theme.border },
                ]}
              />
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: Gutter, gap: Space.xl },
  head: { gap: Space.lg },
  check: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  headText: { gap: Space.xs },
  noPath: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md },
  metric: { flexBasis: '47%', flexGrow: 1, gap: Space.sm, padding: Space.lg },
  metricValue: { flexDirection: 'row', alignItems: 'baseline', gap: Space.xs },
  errorList: { gap: Space.md },
  routePoints: { gap: Space.md, marginTop: Space.lg },
  routePoint: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  questions: { gap: Space.lg, marginVertical: Space.xl },
  scaleBlock: { gap: Space.sm },
  scaleHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  scale: { flexDirection: 'row', gap: Space.sm, alignItems: 'flex-end' },
  scaleTap: { flex: 1, height: TutorTouch, justifyContent: 'flex-end' },
  bar: { borderRadius: 6, borderWidth: 1 },
  notes: { minHeight: 96, paddingTop: Space.md, textAlignVertical: 'top' },
  actions: { gap: Space.sm },
});

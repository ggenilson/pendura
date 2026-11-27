import { mockScore, shouldRecommendAssessment, type ErrorCategory } from '@pendura/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, CircleAlert, GraduationCap, House } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AnimatedNumber,
  Button,
  Card,
  Chip,
  EmptyState,
  Glow,
  Icon,
  ListDivider,
  ListRow,
  LoadingState,
  ProgressRing,
  Section,
  Text,
} from '@/components/kit';
import { Gutter, Space } from '@/constants/theme';
import { stageById } from '@/content/stages';
import { CATEGORY_STAGE, OUTCOME_STYLE } from '@/features/exam/outcome';
import { RouteTrace } from '@/features/session/route-trace';
import { useDashboard, useMockExam } from '@/hooks/use-data';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration, formatKm, formatShortDate } from '@/lib/format';
import type { MockExamDetail } from '@/models/session';

/** Mock exam result (§4.6, §6.8): outcome, score, mistakes on the path, what to practise next. */
export default function ResultScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending } = useMockExam(id);
  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      {isPending ? <LoadingState /> : !data ? <EmptyState icon={CircleAlert} title={t('errors.notFound')} /> : <Result exam={data} />}
    </View>
  );
}

function Result({ exam }: { exam: MockExamDetail }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { fresh } = useLocalSearchParams<{ fresh?: string }>();
  const { data: dashboard } = useDashboard();
  const style = OUTCOME_STYLE[exam.result];
  const score = mockScore(exam);
  const recommend = dashboard ? shouldRecommendAssessment(dashboard.mockExams) : exam.serious > 0;

  useEffect(() => {
    if (fresh !== '1') return;
    if (exam.result === 'likely_fail') haptics.error();
    else if (exam.result === 'at_risk') haptics.warning();
    else haptics.success();
  }, [fresh, exam.result]);

  const counts = exam.session.errors.reduce<Partial<Record<ErrorCategory, { minor: number; serious: number }>>>((acc, e) => {
    const entry = (acc[e.category] ??= { minor: 0, serious: 0 });
    entry[e.severity] += 1;
    return acc;
  }, {});
  const ranked = (Object.entries(counts) as [ErrorCategory, { minor: number; serious: number }][]).sort(
    (a, b) => b[1].serious * 10 + b[1].minor - (a[1].serious * 10 + a[1].minor),
  );

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: insets.top + Space.lg, paddingBottom: insets.bottom + Space.xxl }]}
      showsVerticalScrollIndicator={false}
      testID="exam-result">
      <Animated.View entering={FadeInDown.duration(400)}>
        <Card style={styles.hero}>
          <Glow color={theme[style.color]} cx="50%" cy="10%" r="90%" opacity={0.12} />
          <Text variant="eyebrow" color="textMuted" align="center">
            {t('exam.resultTitle')} · {formatShortDate(exam.createdAt)}
          </Text>
          <Animated.View entering={ZoomIn.delay(150).springify().damping(15)} style={styles.ring}>
            <ProgressRing progress={score / 100} size={168} stroke={12} color={theme[style.color]} accessibilityLabel={`${t('exam.score')}: ${score}`}>
              <AnimatedNumber value={score} variant="hero" delay={300} />
              <Text variant="caption" color="textMuted">
                {t('exam.score')}
              </Text>
            </ProgressRing>
          </Animated.View>
          <View style={styles.outcome}>
            <Icon icon={style.icon} size={24} color={style.color} />
            <Text variant="title2" color={style.color}>
              {t(`exam.outcome.${exam.result}`)}
            </Text>
          </View>
          <Text variant="callout" color="textMuted" align="center">
            {t(`exam.outcomeBody.${exam.result}`)}
          </Text>
          <View style={styles.chips}>
            <Chip tone="warning" label={t('session.minorCount', { count: exam.minor })} />
            <Chip tone="danger" label={t('session.seriousCount', { count: exam.serious })} />
            <Chip label={`${formatKm(exam.session.distanceM / 1000)} ${t('common.km')} · ${formatDuration(exam.session.durationS)}`} />
          </View>
          <Text variant="caption" color="textFaint" align="center">
            {t('common.estimate')}
          </Text>
        </Card>
      </Animated.View>

      {recommend ? (
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <Card>
            <Glow color={theme.info} opacity={0.08} />
            <View style={styles.row}>
              <Icon icon={GraduationCap} color="info" />
              <Text variant="bodyStrong" color="info">
                {t('exam.assessmentTitle')}
              </Text>
            </View>
            <Text variant="callout" color="textMuted" style={styles.gapTop}>
              {t('exam.assessmentBody')}
            </Text>
          </Card>
        </Animated.View>
      ) : null}

      {exam.session.path.length > 1 ? (
        <Animated.View entering={FadeInDown.delay(160).duration(400)}>
          <RouteTrace path={exam.session.path} errors={exam.session.errors} width={width - Gutter * 2} />
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInDown.delay(220).duration(400)}>
        <Section title={t('exam.recommendations')}>
          {ranked.length ? (
            <Card padded={false}>
              {ranked.slice(0, 4).map(([category, c], index) => {
                const stage = stageById(CATEGORY_STAGE[category]);
                return (
                  <View key={category}>
                    {index > 0 ? <ListDivider inset={16} /> : null}
                    <ListRow
                      title={t(`categories.${category}`)}
                      subtitle={[
                        c.serious ? t('session.seriousCount', { count: c.serious }) : null,
                        c.minor ? t('session.minorCount', { count: c.minor }) : null,
                        stage ? `${t('session.stage')} ${stage.id} · ${stage.title}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                      trailing={<Icon icon={ChevronRight} size={18} color="textFaint" />}
                      onPress={() => router.push({ pathname: '/plan/[stageId]', params: { stageId: String(CATEGORY_STAGE[category]) } })}
                    />
                  </View>
                );
              })}
            </Card>
          ) : (
            <Text variant="callout" color="textMuted">
              {t('exam.noErrors')}
            </Text>
          )}
        </Section>
      </Animated.View>

      <Button label={t('session.backHome')} icon={House} variant="secondary" onPress={() => router.dismissTo('/(tabs)/exam')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: Gutter, gap: Space.xl },
  hero: { alignItems: 'center', gap: Space.md, paddingVertical: Space.xxl },
  ring: { marginVertical: Space.sm },
  outcome: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  gapTop: { marginTop: Space.sm },
});

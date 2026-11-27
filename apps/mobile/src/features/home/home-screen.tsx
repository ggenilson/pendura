import { DAYS_BEFORE_EXAM, STAGE_COUNT, type ReadinessBand } from '@pendura/shared';
import { router } from 'expo-router';
import { CalendarClock, ChevronRight, CircleUser, Eye, Play, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import {
  AnimatedNumber,
  Button,
  Card,
  Chip,
  ErrorState,
  Gauge,
  Glow,
  Icon,
  IconButton,
  LoadingState,
  ProgressBar,
  ProgressRing,
  Screen,
  Section,
  Stat,
  Text,
} from '@/components/kit';
import { Space, type ThemeColor } from '@/constants/theme';
import { stageById } from '@/content/stages';
import { SessionRow } from '@/features/session/session-row';
import { useDashboard } from '@/hooks/use-data';
import { currentLocale } from '@/i18n';
import { useTheme } from '@/hooks/use-theme';
import { dayPart, firstNameOf, formatDate, formatHours, formatKm } from '@/lib/format';
import type { Dashboard } from '@/models/dashboard';

export const BAND_COLOR: Record<ReadinessBand, ThemeColor> = {
  not_yet: 'warning',
  almost: 'accent',
  ready: 'success',
};

const enter = (index: number) => FadeInDown.delay(60 + index * 70).duration(420);

export default function HomeScreen() {
  const { data, isPending, isError, refetch } = useDashboard();
  return (
    <Screen tabBar testID="home">
      {isPending ? <LoadingState /> : isError || !data ? <ErrorState onRetry={() => void refetch()} /> : <Home data={data} />}
    </Screen>
  );
}

function Home({ data }: { data: Dashboard }) {
  const { t } = useTranslation();
  const { learner } = data;
  const today = new Date().toLocaleDateString(currentLocale(), { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <Animated.View entering={enter(0)} style={styles.header}>
        <View style={styles.flex}>
          <Text variant="eyebrow" color="textMuted">
            {today}
          </Text>
          <Text variant="title1" numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header">
            {t(`home.${dayPart()}`, { name: firstNameOf(learner.name) })}
          </Text>
          <Text variant="callout" color="textMuted">
            {learner.tutorName ? t('home.withTutor', { tutor: learner.tutorName }) : t('home.noTutor')}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <IconButton icon={Users} label={t('tutor.open')} onPress={() => router.push('/tutor')} testID="open-tutor" />
          <IconButton icon={CircleUser} label={t('tabs.profile')} onPress={() => router.push('/profile')} testID="open-profile" />
        </View>
      </Animated.View>

      <Animated.View entering={enter(1)}>
        <ProgressCard data={data} />
      </Animated.View>

      <Animated.View entering={enter(2)}>
        <TodayCard data={data} />
      </Animated.View>

      <Animated.View entering={enter(3)}>
        <ExamCountdown data={data} />
      </Animated.View>

      <Animated.View entering={enter(4)}>
        <ReadinessCard data={data} />
      </Animated.View>

      <Animated.View entering={enter(5)}>
        <Section title={t('home.mistakes')}>
          {data.topMistakes.length ? (
            <View style={styles.chips}>
              {data.topMistakes.map((m) => (
                <Chip key={m.category} tone="warning" label={`${t(`categories.${m.category}`)} · ${m.count}`} />
              ))}
            </View>
          ) : (
            <Text variant="callout" color="textMuted">
              {t('home.noMistakes')}
            </Text>
          )}
        </Section>
      </Animated.View>

      {data.sessions.length ? (
        <Animated.View entering={enter(6)}>
          <Section title={t('home.recent')}>
            <Card padded={false}>
              {data.sessions.slice(0, 3).map((session, index) => (
                <SessionRow key={session.id} session={session} divider={index > 0} />
              ))}
            </Card>
          </Section>
        </Animated.View>
      ) : null}
    </>
  );
}

function ProgressCard({ data }: { data: Dashboard }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const stage = stageById(data.learner.currentStage);
  const progress = (data.stagesCompleted + Math.min(0.9, currentStageFraction(data))) / STAGE_COUNT;

  return (
    <Card style={styles.progressCard} onPress={() => router.navigate('/(tabs)/plan')} accessibilityLabel={stage?.title}>
      <Glow cx="50%" cy="20%" r="80%" opacity={0.06} />
      <View style={styles.ringRow}>
        <ProgressRing
          progress={progress}
          segments={STAGE_COUNT}
          size={176}
          stroke={11}
          accessibilityLabel={`${t('home.stage')} ${data.learner.currentStage} ${t('home.stageOf', { total: STAGE_COUNT })}`}>
          <Text variant="eyebrow" color="textMuted">
            {t('home.stage')}
          </Text>
          <AnimatedNumber value={data.learner.currentStage} variant="hero" duration={700} delay={250} />
          <Text variant="caption" color="textMuted">
            {t('home.stageOf', { total: STAGE_COUNT })}
          </Text>
        </ProgressRing>
      </View>
      <View style={styles.stageTitle}>
        <Text variant="title3" align="center">
          {stage?.title}
        </Text>
        <Text variant="callout" color="textMuted" align="center">
          {stage?.focus}
        </Text>
      </View>
      <View style={[styles.statsRow, { borderTopColor: theme.border }]}>
        <Stat value={data.totals.sessions} label={t('home.sessions')} delay={300} />
        <Stat value={data.totals.km} unit={t('common.km')} label={t('home.km')} format={formatKm} delay={380} />
        <Stat value={data.totals.hours} unit={t('common.h')} label={t('home.hours')} format={formatHours} delay={460} />
      </View>
    </Card>
  );
}

const currentStageFraction = (data: Dashboard) => {
  const stage = stageById(data.learner.currentStage);
  const done = data.progress.find((p) => p.stage === data.learner.currentStage)?.sessionsDone ?? 0;
  return stage ? done / stage.sessions : 0;
};

function TodayCard({ data }: { data: Dashboard }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const stage = stageById(data.learner.currentStage);
  if (!stage) return null;
  return (
    <Card glow testID="today-card">
      <View style={styles.todayHead}>
        <Text variant="eyebrow" color="accentText">
          {t('home.today')}
        </Text>
        <Chip label={t('home.todayDuration')} icon={CalendarClock} />
      </View>
      <Text variant="title2" style={styles.todayTitle}>
        {t('home.todayStage', { stage: stage.id, title: stage.title })}
      </Text>
      <Text variant="callout" color="textMuted">
        {stage.goal}
      </Text>
      <View style={styles.watch}>
        {stage.watch.slice(0, 2).map((line) => (
          <View key={line} style={styles.watchRow}>
            <View style={[styles.watchIcon, { backgroundColor: theme.accentSoft }]}>
              <Icon icon={Eye} size={14} color="accentText" />
            </View>
            <Text variant="callout" style={styles.flex}>
              {line}
            </Text>
          </View>
        ))}
      </View>
      <Button
        testID="start-session"
        label={t('home.start')}
        icon={Play}
        onPress={() => router.push({ pathname: '/session/prepare', params: { stage: String(stage.id) } })}
      />
    </Card>
  );
}

function ExamCountdown({ data }: { data: Dashboard }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const days = data.daysUntilExam;

  if (days === null) {
    return (
      <Card onPress={() => router.push('/profile/imt-date')} accessibilityLabel={t('home.examUnknown')}>
        <View style={styles.countRow}>
          <View style={styles.flex}>
            <Text variant="bodyStrong">{t('home.examUnknown')}</Text>
            <Text variant="callout" color="textMuted">
              {t('home.examUnknownBody')}
            </Text>
          </View>
          <Icon icon={ChevronRight} color="textFaint" />
        </View>
      </Card>
    );
  }

  if (days === 0) {
    return (
      <Card>
        <Glow color={theme.success} opacity={0.08} />
        <Text variant="title3" color="success">
          {t('home.examNow')}
        </Text>
        <Text variant="callout" color="textMuted">
          {t('home.examNowBody')}
        </Text>
      </Card>
    );
  }

  return (
    <Card testID="exam-countdown">
      <View style={styles.countRow}>
        <AnimatedNumber value={days} variant="hero" duration={1000} delay={300} />
        <View style={styles.flex}>
          <Text variant="bodyStrong">{t('home.examDays', { count: days })}</Text>
          {data.minExamDate ? (
            <Text variant="caption" color="textMuted">
              {t('home.examOn', { date: formatDate(data.minExamDate) })}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.countBar}>
        <ProgressBar progress={(DAYS_BEFORE_EXAM - days) / DAYS_BEFORE_EXAM} height={4} />
      </View>
    </Card>
  );
}

function ReadinessCard({ data }: { data: Dashboard }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { score, band } = data.readiness;
  const color = BAND_COLOR[band];
  return (
    <Card testID="readiness">
      <View style={styles.readinessRow}>
        <Gauge value={score} color={theme[color]} size={148} accessibilityLabel={`${t('home.readiness')}: ${score}`}>
          <AnimatedNumber value={score} variant="title2" duration={1200} delay={250} />
        </Gauge>
        <View style={styles.readinessText}>
          <Text variant="eyebrow" color="textMuted">
            {t('home.readiness')}
          </Text>
          <Text variant="title3" color={color}>
            {t(`home.readinessBands.${band}`)}
          </Text>
          <Text variant="callout" color="textMuted">
            {t(`home.readinessSentences.${band}`)}
          </Text>
        </View>
      </View>
      <Text variant="caption" color="textFaint" style={styles.estimate}>
        {t('common.estimate')}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.md },
  headerActions: { flexDirection: 'row', gap: Space.sm },
  progressCard: { paddingTop: Space.xxl },
  ringRow: { alignItems: 'center' },
  stageTitle: { gap: Space.xxs, marginTop: Space.lg, marginBottom: Space.xl },
  statsRow: { flexDirection: 'row', gap: Space.md, paddingTop: Space.lg, borderTopWidth: StyleSheet.hairlineWidth },
  todayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  todayTitle: { marginTop: Space.md, marginBottom: Space.xs },
  watch: { gap: Space.sm, marginVertical: Space.xl },
  watchRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  watchIcon: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  countRow: { flexDirection: 'row', alignItems: 'center', gap: Space.lg },
  countBar: { marginTop: Space.lg },
  readinessRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  readinessText: { flex: 1, gap: Space.xs },
  estimate: { marginTop: Space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
});

import { levelProgress, levelTier, type TheoryMode } from '@pendura/shared';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ChevronRight, Lock, Play, Trophy, TriangleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import {
  AnimatedNumber,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Gauge,
  Icon,
  LoadingState,
  PressableScale,
  ProgressBar,
  ProgressRing,
  Screen,
  Section,
  Text,
} from '@/components/kit';
import { Radius, Space } from '@/constants/theme';
import pack from '@/content/theory/pack.json';
import { SHOW_REVIEW_BANNER } from '@/lib/config';
import { ACHIEVEMENT_ICONS, MODE_STYLE, TOPIC_ICONS } from '@/features/theory/theory-icons';
import { StreakChip } from '@/features/theory/streak-chip';
import { useTheoryOverview } from '@/features/theory/use-theory';
import { useRefreshAll } from '@/hooks/use-data';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { currentLanguage } from '@/i18n';
import type { FeedbackMode, TheoryOverview } from '@/models/theory';
import { theoryRepository } from '@/repositories/theory-repository';

const enter = (i: number) => FadeInDown.delay(40 + i * 60).duration(380);

export const startQuiz = (mode: TheoryMode, params: { topic?: string; test?: number } = {}) =>
  router.push({
    pathname: '/theory/quiz',
    params: { mode, ...(params.topic ? { topic: params.topic } : {}), ...(params.test !== undefined ? { test: String(params.test) } : {}) },
  });

/** The Código tab (§4.13): daily lesson, test types, progress and gamification. */
export default function TheoryScreen() {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useTheoryOverview();
  return (
    <Screen tabBar testID="theory">
      {isPending ? (
        <LoadingState />
      ) : isError || !data ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : data.total === 0 ? (
        <>
          <Header data={data} />
          <EmptyState icon={TriangleAlert} title={t('theory.emptyTitle')} body={t('theory.emptyBody')} />
        </>
      ) : (
        <Theory data={data} />
      )}
    </Screen>
  );
}

function Header({ data }: { data: TheoryOverview }) {
  const { t } = useTranslation();
  return (
    <View style={styles.header}>
      <View style={styles.flex}>
        <Text variant="title1" accessibilityRole="header">
          {t('theory.title')}
        </Text>
        <Text variant="callout" color="textMuted">
          {t('theory.subtitle')}
        </Text>
      </View>
      <StreakChip streak={data.streak} />
    </View>
  );
}

function Theory({ data }: { data: TheoryOverview }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const unlocked = data.achievements.filter((a) => a.unlockedAt).length;

  return (
    <>
      <Animated.View entering={enter(0)}>
        <Header data={data} />
      </Animated.View>

      {pack.dev && SHOW_REVIEW_BANNER ? (
        <View style={[styles.devBanner, { backgroundColor: theme.warningSoft }]}>
          <Icon icon={TriangleAlert} size={16} color="warning" />
          <Text variant="captionStrong" color="warning" style={styles.flex}>
            {t('theory.devBanner')}
          </Text>
        </View>
      ) : null}

      <Animated.View entering={enter(1)}>
        <LevelCard data={data} />
      </Animated.View>

      <Animated.View entering={enter(2)}>
        <Card glow testID="theory-daily">
          <View style={styles.rowBetween}>
            <Text variant="eyebrow" color="accentText">
              {t('theory.modes.daily.title')}
            </Text>
            {data.dueNow > 0 ? <Chip tone="accent" label={t('theory.due', { count: data.dueNow })} /> : null}
          </View>
          <Text variant="title2" style={styles.dailyTitle}>
            {t('theory.count', { count: Math.min(10, data.total) })}
          </Text>
          <Text variant="callout" color="textMuted" style={styles.dailyBody}>
            {t('theory.modes.daily.body')}
          </Text>
          <Button testID="theory-start-daily" label={t('theory.start')} icon={Play} onPress={() => startQuiz('daily')} />
        </Card>
      </Animated.View>

      <Animated.View entering={enter(3)}>
        <Card onPress={() => startQuiz('exam')} testID="theory-exam" accessibilityLabel={t('theory.modes.exam.title')}>
          <View style={styles.modeHead}>
            <ModeIcon mode="exam" size={44} />
            <View style={styles.flex}>
              <Text variant="title3">{t('theory.modes.exam.title')}</Text>
              <Text variant="caption" color="textMuted">
                {t('theory.modes.exam.body')}
              </Text>
            </View>
            <Icon icon={ChevronRight} color="textFaint" />
          </View>
          {data.recentExams.length ? (
            <View style={styles.examDots} accessibilityLabel={data.recentExams.map((e) => (e.passed ? '✓' : '✗')).join(' ')}>
              {data.recentExams
                .slice(0, 8)
                .reverse()
                .map((exam) => (
                  <View key={exam.id} style={[styles.examDot, { backgroundColor: exam.passed ? theme.success : theme.danger }]}>
                    <Text variant="captionStrong" style={{ color: theme.onAccent }}>
                      {exam.correct}
                    </Text>
                  </View>
                ))}
            </View>
          ) : null}
        </Card>
      </Animated.View>

      <Animated.View entering={enter(4)}>
        <Section title={t('theory.practice')}>
          <View style={styles.grid}>
            <ModeTile mode="topic" onPress={() => router.push('/theory/topics')} />
            <ModeTile mode="fixed" onPress={() => router.push('/theory/tests')} />
            <ModeTile mode="missed" count={data.missed} onPress={() => startQuiz('missed')} />
            <ModeTile mode="unanswered" count={data.total - data.answered} onPress={() => startQuiz('unanswered')} />
            <ModeTile mode="favorites" count={data.favorites} onPress={() => startQuiz('favorites')} />
            <ModeTile mode="blitz" onPress={() => startQuiz('blitz')} />
          </View>
          <FeedbackToggle value={data.profile.feedback} />
        </Section>
      </Animated.View>

      <Animated.View entering={enter(5)}>
        <ReadinessCard data={data} />
      </Animated.View>

      <Animated.View entering={enter(6)}>
        <Section title={t('theory.topicsTitle')} action={{ label: t('home.seeAll'), onPress: () => router.push('/theory/topics') }}>
          <Card padded={false}>
            {data.topics.slice(0, 4).map((topic, index) => (
              <TopicRow key={topic.topic} topic={topic} divider={index > 0} />
            ))}
          </Card>
        </Section>
      </Animated.View>

      <Animated.View entering={enter(7)}>
        <Section
          title={`${t('theory.achievementsTitle')} · ${t('theory.achievementsCount', { unlocked, total: data.achievements.length })}`}
          action={{ label: t('home.seeAll'), onPress: () => router.push('/theory/achievements') }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.badges}>
            {[...data.achievements]
              .sort((a, b) => Number(Boolean(b.unlockedAt)) - Number(Boolean(a.unlockedAt)))
              .map((a) => (
                <Badge key={a.id} id={a.id} unlocked={Boolean(a.unlockedAt)} />
              ))}
          </ScrollView>
        </Section>
      </Animated.View>

      <Animated.View entering={enter(8)}>
        <Card>
          <View style={styles.modeHead}>
            <View style={[styles.iconWell, { backgroundColor: theme.accentSoft }]}>
              <Icon icon={Trophy} color="accentText" />
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong">{t('theory.league.title')}</Text>
              <Text variant="caption" color="textMuted">
                {t('theory.league.body')}
              </Text>
            </View>
            <Text variant="calloutStrong" color="accentText">
              {t('theory.xp', { xp: data.weekXp })}
            </Text>
          </View>
        </Card>
      </Animated.View>

      <Text variant="caption" color="textFaint" align="center">
        {t('theory.source')}
        {currentLanguage() === 'en' ? ` · ${t('theory.officialNote')}` : ''}
      </Text>
    </>
  );
}

function LevelCard({ data }: { data: TheoryOverview }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { level, into, needed, fraction } = levelProgress(data.profile.xp);
  const goal = data.profile.dailyGoal;
  const done = data.todayXp >= goal;
  return (
    <Card style={styles.levelCard}>
      <PressableScale
        onPress={() => router.push('/theory/goal')}
        accessibilityRole="button"
        accessibilityLabel={`${t('theory.dailyGoal')}: ${t('theory.goalProgress', { xp: data.todayXp, goal })}`}
        testID="theory-goal">
        <ProgressRing progress={data.todayXp / goal} size={104} stroke={9} color={done ? theme.success : theme.accent}>
          <AnimatedNumber value={data.todayXp} variant="title3" />
          <Text variant="caption" color="textMuted">
            / {goal} XP
          </Text>
        </ProgressRing>
      </PressableScale>
      <View style={styles.levelText}>
        <Text variant="eyebrow" color={done ? 'success' : 'textMuted'}>
          {done ? t('theory.goalDone') : t('theory.dailyGoal')}
        </Text>
        <Text variant="title3">{t(`theory.tiers.${levelTier(level)}`)}</Text>
        <Text variant="callout" color="textMuted">
          {t('theory.level', { level })} · {t('theory.xp', { xp: data.profile.xp })}
        </Text>
        <ProgressBar progress={fraction} height={5} />
        <Text variant="caption" color="textFaint">
          {t('theory.xpToNext', { xp: needed - into, next: level + 1 })}
        </Text>
      </View>
    </Card>
  );
}

function ModeIcon({ mode, size = 40 }: { mode: TheoryMode; size?: number }) {
  const theme = useTheme();
  const s = MODE_STYLE[mode];
  return (
    <View style={[styles.iconWell, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: theme[s.soft] }]}>
      <Icon icon={s.icon} size={size * 0.48} color={s.color} />
    </View>
  );
}

function ModeTile({ mode, count, onPress }: { mode: TheoryMode; count?: number; onPress: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const empty = count === 0;
  return (
    <PressableScale
      testID={`theory-mode-${mode}`}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      disabled={empty}
      accessibilityRole="button"
      accessibilityLabel={`${t(`theory.modes.${mode}.title`)}${count !== undefined ? `, ${count}` : ''}`}
      style={[styles.tile, { backgroundColor: theme.surface, borderColor: theme.border, opacity: empty ? 0.5 : 1 }]}>
      <View style={styles.rowBetween}>
        <ModeIcon mode={mode} />
        {count !== undefined ? (
          <Text variant="calloutStrong" color="textMuted">
            {count}
          </Text>
        ) : null}
      </View>
      <Text variant="bodyStrong" numberOfLines={1}>
        {t(`theory.modes.${mode}.title`)}
      </Text>
      <Text variant="caption" color="textMuted" numberOfLines={2}>
        {t(`theory.modes.${mode}.body`)}
      </Text>
    </PressableScale>
  );
}

function FeedbackToggle({ value }: { value: FeedbackMode }) {
  const { t } = useTranslation();
  const refreshAll = useRefreshAll();
  const set = useMutation({
    mutationFn: theoryRepository.setFeedback,
    onSuccess: () => void refreshAll(),
  });
  return (
    <View style={styles.feedbackRow}>
      <Text variant="captionStrong" color="textMuted">
        {t('theory.feedback.title')}
      </Text>
      {(['instant', 'end'] as const).map((option) => (
        <Chip
          key={option}
          testID={`theory-feedback-${option}`}
          label={t(`theory.feedback.${option}`)}
          selected={value === option}
          onPress={() => set.mutate(option)}
        />
      ))}
    </View>
  );
}

function ReadinessCard({ data }: { data: TheoryOverview }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const color = data.readiness.ready ? theme.success : data.readiness.score >= 50 ? theme.accent : theme.warning;
  return (
    <Card>
      <View style={styles.readiness}>
        <Gauge value={data.readiness.score} color={color} size={130}>
          <AnimatedNumber value={data.readiness.score} variant="title3" />
        </Gauge>
        <View style={styles.flex}>
          <Text variant="eyebrow" color="textMuted">
            {t('theory.readiness')}
          </Text>
          <Text variant="bodyStrong" color={data.readiness.ready ? 'success' : 'text'}>
            {data.readiness.ready ? t('theory.readyYes') : t('theory.readyNo')}
          </Text>
          <Text variant="caption" color="textMuted">
            {t('theory.answered', { answered: data.answered, total: data.total })} · {t('theory.mastered', { mastered: data.mastered, total: data.total })}
          </Text>
        </View>
      </View>
      <Text variant="caption" color="textFaint" style={styles.estimate}>
        {t('common.estimate')}
      </Text>
    </Card>
  );
}

export function TopicRow({ topic, divider }: { topic: TheoryOverview['topics'][number]; divider?: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const glyph = TOPIC_ICONS[topic.topic];
  return (
    <PressableScale
      testID={`theory-topic-${topic.topic}`}
      scaleTo={0.99}
      onPress={() => {
        haptics.select();
        startQuiz('topic', { topic: topic.topic });
      }}
      accessibilityRole="button"
      accessibilityLabel={`${t(`theory.topics.${topic.topic}` as 'theory.topics.signs')}, ${t('theory.mastered', { mastered: topic.mastered, total: topic.total })}`}
      style={[styles.topicRow, divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
      <View style={[styles.iconWell, { backgroundColor: theme.surfaceRaised }]}>{glyph ? <Icon icon={glyph} size={18} color="textMuted" /> : null}</View>
      <View style={styles.topicText}>
        <View style={styles.rowBetween}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.flex}>
            {t(`theory.topics.${topic.topic}` as 'theory.topics.signs')}
          </Text>
          <Text variant="caption" color="textMuted">
            {topic.mastered}/{topic.total}
          </Text>
        </View>
        <ProgressBar progress={topic.total ? topic.mastered / topic.total : 0} height={4} color={theme.success} />
      </View>
    </PressableScale>
  );
}

export function Badge({ id, unlocked, large }: { id: keyof typeof ACHIEVEMENT_ICONS; unlocked: boolean; large?: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const size = large ? 64 : 56;
  return (
    <View style={[styles.badge, large && styles.badgeLarge]} accessible accessibilityLabel={`${t(`theory.achievements.${id}.name`)}${unlocked ? '' : `, ${t('theory.locked')}`}`}>
      <View
        style={[
          styles.badgeCircle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: unlocked ? theme.accentSoft : theme.surfaceRaised,
            borderColor: unlocked ? theme.accent : theme.border,
          },
        ]}>
        <Icon icon={unlocked ? ACHIEVEMENT_ICONS[id] : Lock} size={size * 0.42} color={unlocked ? 'accentText' : 'textFaint'} />
      </View>
      <Text variant="caption" color={unlocked ? 'text' : 'textFaint'} align="center" numberOfLines={2}>
        {t(`theory.achievements.${id}.name`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.md },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Space.sm },
  devBanner: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, padding: Space.md, borderRadius: Radius.button },
  levelCard: { flexDirection: 'row', alignItems: 'center', gap: Space.xl },
  levelText: { flex: 1, gap: Space.xs },
  dailyTitle: { marginTop: Space.sm },
  dailyBody: { marginBottom: Space.xl, marginTop: Space.xs },
  modeHead: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  iconWell: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  examDots: { flexDirection: 'row', gap: Space.xs, marginTop: Space.lg, flexWrap: 'wrap' },
  examDot: { minWidth: 30, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Space.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md },
  tile: { flexBasis: '47%', flexGrow: 1, borderWidth: 1, borderRadius: Radius.card, padding: Space.lg, gap: Space.xs, minHeight: 132 },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, flexWrap: 'wrap' },
  readiness: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  estimate: { marginTop: Space.sm },
  topicRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md, padding: Space.lg },
  topicText: { flex: 1, gap: Space.sm },
  badges: { gap: Space.lg, paddingVertical: Space.xs },
  badge: { width: 76, alignItems: 'center', gap: Space.xs },
  badgeLarge: { width: 96 },
  badgeCircle: { borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});

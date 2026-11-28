import { isTheoryTest, levelForXp, levelProgress, type AchievementId } from '@pendura/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, CircleAlert, Flame, RotateCcw, Sparkles, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedNumber, Button, Card, Confetti, EmptyState, Glow, Icon, LoadingState, ProgressBar, ProgressRing, Section, Text } from '@/components/kit';
import { Gutter, Radius, Space } from '@/constants/theme';
import { theoryQuestion } from '@/content/theory';
import { Badge, startQuiz } from '@/features/theory/theory-screen';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { theoryRepository } from '@/repositories/theory-repository';

/** After a session: result, XP, level, streak, new achievements and a review of mistakes. */
export default function TheoryResultScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending } = useQuery({
    queryKey: ['theory-result', id],
    queryFn: async () => ({
      session: await theoryRepository.session(id),
      answers: await theoryRepository.answers(id),
      profile: await theoryRepository.profile(),
    }),
  });
  if (isPending) return <LoadingState />;
  if (!data?.session) return <EmptyState icon={CircleAlert} title={t('errors.notFound')} />;
  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <Result {...data} session={data.session} />
    </View>
  );
}

function Result({
  session,
  answers,
  profile,
}: {
  session: NonNullable<Awaited<ReturnType<typeof theoryRepository.session>>>;
  answers: Awaited<ReturnType<typeof theoryRepository.answers>>;
  profile: Awaited<ReturnType<typeof theoryRepository.profile>>;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ xpBefore?: string; streak?: string; earned?: string }>();
  const xpBefore = Number(params.xpBefore ?? profile.xp);
  const earned = (params.earned ? params.earned.split(',').filter(Boolean) : []) as AchievementId[];
  const levelUp = levelForXp(profile.xp) > levelForXp(xpBefore);
  const test = isTheoryTest(session.mode);
  const total = test ? session.questionIds.length : answers.length;
  const graded = session.passed !== null;
  const good = graded ? Boolean(session.passed) : total > 0 && session.correct / total >= 0.7;
  const color = graded ? (session.passed ? theme.success : theme.danger) : theme.accent;
  const wrong = answers.filter((a) => !a.correct);
  const { level, fraction } = levelProgress(profile.xp);
  const celebrate = good || levelUp || earned.length > 0;

  useEffect(() => {
    if (graded && !session.passed) haptics.error();
    else haptics.success();
  }, [graded, session.passed]);

  const title = session.mode === 'blitz'
    ? t('theory.result.blitzScore', { count: session.correct })
    : graded
      ? session.passed
        ? t('theory.result.passed')
        : t('theory.result.failed')
      : t('theory.result.done');

  return (
    <>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + Space.lg, paddingBottom: Space.xxl }]} showsVerticalScrollIndicator={false} testID="theory-result">
        <Card style={styles.hero}>
          <Glow color={color} cx="50%" cy="10%" r="90%" opacity={0.12} />
          <Animated.View entering={ZoomIn.springify().damping(15)}>
            <ProgressRing progress={total ? session.correct / total : 0} size={164} stroke={12} color={color} accessibilityLabel={t('theory.result.score', { correct: session.correct, total })}>
              <AnimatedNumber value={session.correct} variant="hero" delay={200} />
              <Text variant="caption" color="textMuted">
                / {total}
              </Text>
            </ProgressRing>
          </Animated.View>
          <Text variant="title1" align="center" style={{ color }} testID="theory-result-title">
            {title}
          </Text>
          <Text variant="callout" color="textMuted" align="center">
            {t('theory.result.score', { correct: session.correct, total })}
            {session.wrong ? ` · ${t('theory.result.wrong', { count: session.wrong })}` : ''}
          </Text>
          {test ? (
            <Text variant="caption" color="textFaint" align="center">
              {t('theory.result.examNote')}
            </Text>
          ) : null}
        </Card>

        <Animated.View entering={FadeInDown.delay(150).duration(380)}>
          <Card>
            <View style={styles.xpRow}>
              <Icon icon={Sparkles} color="accentText" />
              <AnimatedNumber value={session.xp} variant="title2" color="accentText" format={(n) => `+${Math.round(n)} XP`} delay={350} />
              <View style={styles.flex} />
              <Text variant="calloutStrong" color="textMuted">
                {t('theory.level', { level })}
              </Text>
            </View>
            <View style={styles.gapTop}>
              <ProgressBar progress={fraction} />
            </View>
            {levelUp ? (
              <Animated.View entering={ZoomIn.delay(500)} style={[styles.banner, { backgroundColor: theme.accentSoft }]}>
                <Text variant="bodyStrong" color="accentText">
                  {t('theory.result.levelUp', { level })}
                </Text>
              </Animated.View>
            ) : null}
            {params.streak ? (
              <Animated.View entering={ZoomIn.delay(650)} style={[styles.banner, { backgroundColor: theme.accentSoft }]}>
                <Icon icon={Flame} size={18} color="accentText" strokeWidth={2.4} />
                <Text variant="bodyStrong" color="accentText">
                  {t('theory.result.streakUp', { count: Number(params.streak) })}
                </Text>
              </Animated.View>
            ) : null}
          </Card>
        </Animated.View>

        {earned.length ? (
          <Animated.View entering={FadeInDown.delay(250).duration(380)}>
            <Section title={t('theory.result.newAchievement')}>
              <Card>
                <View style={styles.badges}>
                  {earned.map((id) => (
                    <Animated.View key={id} entering={ZoomIn.delay(700).springify()}>
                      <Badge id={id} unlocked large />
                    </Animated.View>
                  ))}
                </View>
              </Card>
            </Section>
          </Animated.View>
        ) : null}

        {wrong.length ? (
          <Animated.View entering={FadeInDown.delay(300).duration(380)}>
            <Section title={t('theory.result.review')}>
              <Card padded={false}>
                {wrong.map((a, index) => {
                  const q = theoryQuestion(a.questionId);
                  if (!q) return null;
                  return (
                    <View key={a.questionId} style={[styles.reviewRow, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
                      <Text variant="calloutStrong">{q.text}</Text>
                      <View style={styles.reviewLine}>
                        <Icon icon={X} size={14} color="danger" strokeWidth={3} />
                        <Text variant="caption" color="danger" style={styles.flex}>
                          {t('theory.result.yourAnswer', { key: a.chosen })} {q.options.find((o) => o.key === a.chosen)?.text}
                        </Text>
                      </View>
                      <View style={styles.reviewLine}>
                        <Icon icon={Check} size={14} color="success" strokeWidth={3} />
                        <Text variant="caption" color="success" style={styles.flex}>
                          {t('theory.quiz.correctAnswer', { key: q.answer })} {q.options.find((o) => o.key === q.answer)?.text}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </Card>
            </Section>
          </Animated.View>
        ) : null}

      </ScrollView>
      <View style={[styles.actions, { paddingBottom: insets.bottom + Space.md, borderTopColor: theme.border, backgroundColor: theme.bg }]}>
        <Button
          testID="theory-result-close"
          label={t('theory.result.close')}
          onPress={() => router.dismissTo('/(tabs)/theory')}
        />
        <Button
          label={t('theory.result.again')}
          icon={RotateCcw}
          variant="secondary"
          onPress={() => {
            router.back();
            startQuiz(session.mode, { topic: session.topic ?? undefined, test: session.fixedTest ?? undefined });
          }}
        />
      </View>
      <Confetti play={celebrate} originY={0.25} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: Gutter, gap: Space.xl },
  hero: { alignItems: 'center', gap: Space.md, paddingVertical: Space.xxl },
  xpRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  gapTop: { marginTop: Space.md },
  banner: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, padding: Space.md, borderRadius: Radius.button, marginTop: Space.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md, justifyContent: 'center' },
  reviewRow: { padding: Space.lg, gap: Space.sm },
  reviewLine: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.sm },
  actions: { gap: Space.sm, paddingHorizontal: Gutter, paddingTop: Space.md, borderTopWidth: StyleSheet.hairlineWidth },
});

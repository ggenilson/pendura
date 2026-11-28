import { BLITZ_SECONDS, isTheoryTest, THEORY_EXAM, THEORY_MODES, type TheoryMode } from '@pendura/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Bookmark, BookmarkCheck, Check, Timer, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, EmptyState, Icon, IconButton, LoadingState, PressableScale, ProgressBar, Text } from '@/components/kit';
import { Font, Gutter, Radius, Space, TutorTouch } from '@/constants/theme';
import { theoryImage, theoryQuestion, type TheoryQuestion } from '@/content/theory';
import { MODE_STYLE } from '@/features/theory/theory-icons';
import { useRefreshAll } from '@/hooks/use-data';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { formatClock } from '@/lib/format';
import type { TheorySession } from '@/models/theory';
import { theoryRepository } from '@/repositories/theory-repository';
import { syncAll } from '@/repositories/sync-repository';

const isMode = (value: unknown): value is TheoryMode => typeof value === 'string' && (THEORY_MODES as readonly string[]).includes(value);

/** Runs one study session in any mode (§4.13). */
export default function QuizScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const params = useLocalSearchParams<{ mode?: string; topic?: string; test?: string }>();
  const mode: TheoryMode = isMode(params.mode) ? params.mode : 'daily';
  const profile = useQuery({ queryKey: ['theory-profile'], queryFn: theoryRepository.profile });
  const start = useMutation({
    mutationFn: () => theoryRepository.start(mode, { topic: params.topic, fixedTest: params.test ? Number(params.test) : undefined }),
  });

  useEffect(() => {
    start.mutate();
    // Start once per screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!start.data || !profile.data) return <View style={[styles.flex, { backgroundColor: theme.bg }]}>{start.isError ? null : <LoadingState />}</View>;
  if (start.data.questionIds.length === 0) {
    return (
      <View style={[styles.flex, styles.center, { backgroundColor: theme.bg }]}>
        <EmptyState icon={MODE_STYLE[mode].icon} title={t(`theory.modes.${mode}.title`)} body={t('theory.emptyMode')} action={{ label: t('common.back'), onPress: () => router.back() }} />
      </View>
    );
  }
  // The mock exam always corrects at the end; the lightning round always instantly.
  const instant = mode === 'blitz' ? true : mode === 'exam' ? false : profile.data.feedback === 'instant';
  return <Quiz session={start.data} instant={instant} />;
}

function Quiz({ session, instant }: { session: TheorySession; instant: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const refreshAll = useRefreshAll();
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<{ correct: boolean; answer: string; xp: number } | null>(null);
  const [favorite, setFavorite] = useState(false);
  const finishing = useRef(false);
  const questionId = session.questionIds[index]!;
  const question = theoryQuestion(questionId);
  const last = index === session.questionIds.length - 1;
  // Every test runs against the exam clock (30 minutes); the lightning round against 60 s.
  const test = isTheoryTest(session.mode);
  const timed = test || session.mode === 'blitz';
  const limit = test ? THEORY_EXAM.minutes * 60 : BLITZ_SECONDS;
  const [remaining, setRemaining] = useState(limit);

  const finish = useMutation({
    mutationFn: () => theoryRepository.finish(session.id),
    onSuccess: async (outcome) => {
      void syncAll().catch(() => undefined);
      await refreshAll();
      router.replace({ pathname: '/theory/result/[id]', params: { id: outcome.session.id, xpBefore: String(outcome.xpBefore), streak: outcome.streakReached ? String(outcome.streak) : '', earned: outcome.newAchievements.join(',') } });
    },
  });

  const end = () => {
    if (finishing.current) return;
    finishing.current = true;
    finish.mutate();
  };

  useEffect(() => {
    void theoryRepository.isFavorite(questionId).then(setFavorite);
  }, [questionId]);

  useEffect(() => {
    if (!timed) return;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const left = Math.max(0, limit - Math.floor((Date.now() - startedAt) / 1000));
      setRemaining(left);
      if (left === 0) {
        clearInterval(timer);
        haptics.warning();
        end();
      }
    }, 250);
    return () => clearInterval(timer);
    // Runs once for the whole session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goNext = () => {
    if (last) return end();
    setIndex((i) => i + 1);
    setChosen(null);
    setRevealed(null);
  };

  const choose = async (key: string) => {
    if (revealed || finish.isPending) return;
    if (!instant) {
      haptics.select();
      setChosen(key);
      return;
    }
    setChosen(key);
    const result = await theoryRepository.answer(session, questionId, key);
    setRevealed(result);
    if (result.correct) {
      haptics.success();
    } else {
      haptics.error();
    }
    // The lightning round keeps moving on its own.
    if (session.mode === 'blitz') setTimeout(goNext, result.correct ? 350 : 900);
  };

  const confirm = async () => {
    if (!chosen) return;
    await theoryRepository.answer(session, questionId, chosen);
    goNext();
  };

  const quit = () =>
    Alert.alert(t('theory.quiz.quitTitle'), t('theory.quiz.quitBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('theory.quiz.quit'), style: 'destructive', onPress: () => router.back() },
    ]);

  const toggleFavorite = async () => {
    haptics.select();
    await theoryRepository.toggleFavorite(questionId);
    setFavorite((f) => !f);
  };

  if (!question) return null;

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg, paddingTop: insets.top + Space.sm }]} testID="theory-quiz">
      <View style={styles.top}>
        <IconButton icon={X} label={t('common.close')} onPress={quit} testID="quiz-close" />
        <View style={styles.flex}>
          <ProgressBar progress={(index + (revealed || chosen ? 1 : 0)) / session.questionIds.length} />
        </View>
        <View style={[styles.counter, { backgroundColor: theme.surfaceRaised }]} testID="quiz-counter">
          <Text variant="calloutStrong" color="text" style={styles.tabular}>
            {t('theory.quiz.questionOf', { current: index + 1, total: session.questionIds.length })}
          </Text>
        </View>
        {timed ? (
          <View style={[styles.timer, { backgroundColor: remaining <= 10 ? theme.dangerSoft : theme.surfaceRaised }]} accessibilityLabel={`${t('theory.quiz.timeLeft')} ${formatClock(remaining)}`}>
            <Icon icon={Timer} size={14} color={remaining <= 10 ? 'danger' : 'textMuted'} />
            <Text variant="calloutStrong" color={remaining <= 10 ? 'danger' : 'text'} style={styles.tabular}>
              {formatClock(remaining)}
            </Text>
          </View>
        ) : null}
        <IconButton icon={favorite ? BookmarkCheck : Bookmark} label={favorite ? t('theory.quiz.unfavorite') : t('theory.quiz.favorite')} onPress={() => void toggleFavorite()} testID="quiz-favorite" />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Animated.View key={questionId} entering={FadeInDown.springify().damping(20).stiffness(200)} style={styles.questionBlock}>
          <QuestionImage question={question} />
          <Text style={[styles.questionText, { color: theme.text }]} accessibilityRole="header" testID="quiz-question">
            {question.text}
          </Text>
          <View style={styles.options}>
            {question.options.map((option) => (
              <OptionButton
                key={option.key}
                option={option}
                state={
                  revealed
                    ? option.key === revealed.answer
                      ? 'correct'
                      : option.key === chosen
                        ? 'wrong'
                        : 'idle'
                    : option.key === chosen
                      ? 'selected'
                      : 'idle'
                }
                onPress={() => void choose(option.key)}
              />
            ))}
          </View>
        </Animated.View>
      </ScrollView>

      {revealed?.xp ? <XpFlash key={questionId} amount={revealed.xp} /> : null}

      <View style={[styles.footer, { paddingBottom: insets.bottom + Space.md, borderTopColor: theme.border }]}>
        {revealed && session.mode !== 'blitz' ? (
          <Animated.View entering={FadeInUp.duration(220)} style={styles.feedback}>
            <View style={styles.feedbackHead}>
              <View style={[styles.feedbackIcon, { backgroundColor: revealed.correct ? theme.successSoft : theme.dangerSoft }]}>
                <Icon icon={revealed.correct ? Check : X} size={18} color={revealed.correct ? 'success' : 'danger'} strokeWidth={3} />
              </View>
              <Text variant="title3" color={revealed.correct ? 'success' : 'danger'}>
                {revealed.correct ? t('theory.quiz.correct') : t('theory.quiz.wrong')}
              </Text>
              {!revealed.correct ? (
                <Text variant="calloutStrong" color="textMuted">
                  {t('theory.quiz.correctAnswer', { key: revealed.answer })}
                </Text>
              ) : null}
            </View>
            <Text variant="callout" color="textMuted" numberOfLines={4}>
              {question.explanation ?? t('theory.quiz.noExplanation')}
              {question.legalReference ? ` (${question.legalReference})` : ''}
            </Text>
            <Button testID="quiz-next" label={last ? t('theory.quiz.finish') : t('theory.quiz.next')} onPress={goNext} loading={finish.isPending} />
          </Animated.View>
        ) : !instant ? (
          <Button testID="quiz-next" label={last ? t('theory.quiz.finish') : t('theory.quiz.next')} disabled={!chosen} loading={finish.isPending} onPress={() => void confirm()} />
        ) : session.mode === 'blitz' ? (
          <Text variant="captionStrong" color="textMuted" align="center">
            {t('theory.modes.blitz.body')}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function QuestionImage({ question }: { question: TheoryQuestion }) {
  const theme = useTheme();
  const [zoomed, setZoomed] = useState(false);
  const source = theoryImage(question.image);
  if (!source) return null;
  return (
    <PressableScale onPress={() => setZoomed((z) => !z)} scaleTo={0.99} accessibilityRole="imagebutton" accessibilityLabel={question.text}>
      <View style={[styles.image, { height: zoomed ? 300 : 200, backgroundColor: theme.surfaceSunken, borderColor: theme.border }]}>
        <Image source={source} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} />
      </View>
    </PressableScale>
  );
}

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong';

export function OptionButton({ option, state, onPress }: { option: { key: string; text: string }; state: OptionState; onPress: () => void }) {
  const theme = useTheme();
  const palette = {
    idle: { bg: theme.surface, border: theme.border, key: theme.surfaceRaised, keyText: theme.textMuted },
    selected: { bg: theme.accentSoft, border: theme.accent, key: theme.accent, keyText: theme.onAccent },
    correct: { bg: theme.successSoft, border: theme.success, key: theme.success, keyText: theme.onAccent },
    wrong: { bg: theme.dangerSoft, border: theme.danger, key: theme.danger, keyText: theme.onAccent },
  }[state];
  return (
    <PressableScale
      testID={`quiz-option-${option.key}`}
      onPress={onPress}
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={`${option.key}) ${option.text}`}
      accessibilityState={{ selected: state !== 'idle' }}
      style={[styles.option, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <View style={[styles.optionKey, { backgroundColor: palette.key }]}>
        {state === 'correct' ? (
          <Animated.View entering={ZoomIn}>
            <Icon icon={Check} size={16} tint={palette.keyText} strokeWidth={3} />
          </Animated.View>
        ) : state === 'wrong' ? (
          <Icon icon={X} size={16} tint={palette.keyText} strokeWidth={3} />
        ) : (
          <Text style={[styles.optionKeyText, { color: palette.keyText }]}>{option.key.toUpperCase()}</Text>
        )}
      </View>
      <Text variant="body" style={styles.flex}>
        {option.text}
      </Text>
    </PressableScale>
  );
}

function XpFlash({ amount }: { amount: number }) {
  const theme = useTheme();
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 900);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <Animated.View entering={FadeInUp.springify().damping(14)} exiting={FadeOut} style={[styles.xpFlash, { backgroundColor: theme.accent }]} pointerEvents="none">
      <Animated.Text entering={FadeIn} style={[styles.xpText, { color: theme.onAccent }]}>
        +{amount} XP
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingHorizontal: Gutter, paddingBottom: Space.md },
  timer: { flexDirection: 'row', alignItems: 'center', gap: Space.xs, paddingHorizontal: Space.md, height: 32, borderRadius: Radius.chip },
  counter: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: Space.md, height: 32, borderRadius: Radius.chip },
  tabular: { fontVariant: ['tabular-nums'] },
  body: { paddingHorizontal: Gutter, paddingBottom: Space.xxl },
  questionBlock: { gap: Space.lg },
  image: { borderRadius: Radius.card, borderWidth: 1, overflow: 'hidden' },
  questionText: { fontFamily: Font.semiBold, fontSize: 19, lineHeight: 27 },
  options: { gap: Space.md },
  option: { flexDirection: 'row', alignItems: 'center', gap: Space.md, minHeight: TutorTouch, padding: Space.md, borderRadius: Radius.card, borderWidth: 1.5 },
  optionKey: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  optionKeyText: { fontFamily: Font.display, fontSize: 15, lineHeight: 20 },
  footer: { paddingHorizontal: Gutter, paddingTop: Space.md, borderTopWidth: StyleSheet.hairlineWidth, minHeight: 80, justifyContent: 'center' },
  feedback: { gap: Space.md },
  feedbackHead: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, flexWrap: 'wrap' },
  feedbackIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  xpFlash: { position: 'absolute', alignSelf: 'center', top: '42%', paddingHorizontal: Space.lg, paddingVertical: Space.sm, borderRadius: Radius.chip },
  xpText: { fontFamily: Font.display, fontSize: 22, lineHeight: 28 },
});

import { Check, ChevronLeft, ChevronRight, Share2, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, EmptyState, IconButton, LoadingState, ProgressBar, Text } from '@/components/kit';
import { Radius, Space } from '@/constants/theme';
import { OptionButton, QuestionImage, type OptionState } from '@/features/theory/quiz-screen';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { REVIEW_QUEUE, theoryReviewRepository, type Review, type ReviewVerdict } from '@/repositories/theory-review-repository';

/**
 * Tutor review mode, least certain answers first. Confirm the AI answer, pick another option to
 * correct it, or reject a broken question. Export the verdicts when done.
 */
export default function ReviewScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [reviews, setReviews] = useState<Map<string, Review> | null>(null);
  const [index, setIndex] = useState(0);
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    void theoryReviewRepository.all().then((all) => {
      setReviews(all);
      // Resume at the first question without a verdict.
      const first = REVIEW_QUEUE.findIndex((q) => !all.has(q.id));
      setIndex(first === -1 ? 0 : first);
    });
  }, []);

  const go = useCallback((delta: number) => {
    setPending(null);
    setIndex((i) => Math.min(REVIEW_QUEUE.length - 1, Math.max(0, i + delta)));
  }, []);

  const question = REVIEW_QUEUE[index];
  if (!reviews) return <LoadingState />;
  if (!question) return <EmptyState icon={Check} title={t('theory.review.emptyTitle')} body={t('theory.review.emptyBody')} />;

  const review = reviews.get(question.id);
  const shown = pending ?? review?.answer ?? question.answer;
  const changed = shown !== question.answer;
  const confidence = question.confidence != null ? Math.round(question.confidence * 100) : null;

  const save = async (verdict: ReviewVerdict, answer: string | null) => {
    haptics.success();
    await theoryReviewRepository.save({ questionId: question.id, verdict, answer });
    setReviews((prev) => new Map(prev).set(question.id, { questionId: question.id, verdict, answer, note: null, reviewedAt: new Date().toISOString() }));
    go(1);
  };

  const stateFor = (key: string): OptionState => (key !== shown ? 'idle' : changed ? 'selected' : 'correct');

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]} testID="theory-review">
      <View style={styles.top}>
        <IconButton icon={ChevronLeft} label={t('theory.review.prev')} onPress={() => go(-1)} testID="review-prev" />
        <View style={styles.flex}>
          <ProgressBar progress={reviews.size / REVIEW_QUEUE.length} />
        </View>
        <Text variant="captionStrong" color="textMuted" style={styles.tabular} testID="review-counter">
          {t('theory.review.counter', { current: index + 1, total: REVIEW_QUEUE.length })}
        </Text>
        <IconButton icon={ChevronRight} label={t('theory.review.next')} onPress={() => go(1)} testID="review-next" />
        <IconButton
          icon={Share2}
          label={t('theory.review.export')}
          onPress={() => void theoryReviewRepository.exportJson().then((message) => Share.share({ message }))}
          testID="review-export"
        />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.chips}>
          {confidence != null ? <Chip label={t('theory.review.confidence', { value: confidence })} tone={confidence < 60 ? 'warning' : 'neutral'} /> : null}
          {review ? <Chip label={t(`theory.review.verdict.${review.verdict}`)} tone={review.verdict === 'rejected' ? 'danger' : 'success'} /> : null}
          {question.legalReference ? (
            <Text variant="caption" color="textFaint">
              {question.legalReference}
            </Text>
          ) : null}
        </View>

        <QuestionImage question={question} />
        <Text style={[styles.questionText, { color: theme.text }]} accessibilityRole="header" testID="review-question">
          {question.text}
        </Text>
        <View style={styles.options}>
          {question.options.map((option) => (
            <OptionButton key={option.key} option={option} state={stateFor(option.key)} onPress={() => setPending(option.key)} />
          ))}
        </View>

        <View style={[styles.note, { backgroundColor: theme.surfaceRaised }]}>
          <Text variant="captionStrong" color="textMuted">
            {t('theory.review.aiAnswer', { key: question.answer.toUpperCase() })}
          </Text>
          <Text variant="callout" color="textMuted">
            {question.explanation ?? t('theory.quiz.noExplanation')}
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Space.md, borderTopColor: theme.border }]}>
        <Button
          testID="review-confirm"
          icon={Check}
          label={changed ? t('theory.review.correct', { key: shown.toUpperCase() }) : t('theory.review.confirm')}
          onPress={() => void save(changed ? 'corrected' : 'confirmed', shown)}
        />
        <Button testID="review-reject" icon={X} variant="secondary" label={t('theory.review.reject')} onPress={() => void save('rejected', null)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  top: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.lg, paddingBottom: Space.sm },
  body: { padding: Space.lg, gap: Space.lg },
  chips: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Space.sm },
  questionText: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  options: { gap: Space.sm },
  note: { padding: Space.md, borderRadius: Radius.button, gap: Space.xs },
  footer: { padding: Space.lg, gap: Space.sm, borderTopWidth: StyleSheet.hairlineWidth },
});

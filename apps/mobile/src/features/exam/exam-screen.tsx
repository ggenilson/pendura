import { shouldRecommendAssessment } from '@pendura/shared';
import { router } from 'expo-router';
import { ClipboardCheck, GraduationCap, History, Play } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button, Card, Chip, EmptyState, ErrorState, Glow, Icon, LoadingState, Screen, Section, Text } from '@/components/kit';
import { Space } from '@/constants/theme';
import { OUTCOME_STYLE } from '@/features/exam/outcome';
import { ScoreChart } from '@/features/exam/score-chart';
import { useDashboard } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';
import { formatShortDate } from '@/lib/format';
import type { Dashboard } from '@/models/dashboard';

export default function ExamScreen() {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useDashboard();
  return (
    <Screen tabBar testID="exam">
      <View style={styles.head}>
        <Text variant="title1" accessibilityRole="header">
          {t('exam.title')}
        </Text>
        <Text color="textMuted">{t('exam.subtitle')}</Text>
      </View>
      {isPending ? <LoadingState /> : isError || !data ? <ErrorState onRetry={() => void refetch()} /> : <Exam data={data} />}
    </Screen>
  );
}

function Exam({ data }: { data: Dashboard }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const last = data.mockExams[0];
  const recommend = shouldRecommendAssessment(data.mockExams);

  return (
    <>
      <Animated.View entering={FadeInDown.duration(400)}>
        <Card glow>
          <View style={styles.mockHead}>
            <View style={[styles.mockIcon, { backgroundColor: theme.accentSoft }]}>
              <Icon icon={ClipboardCheck} size={22} color="accentText" />
            </View>
            <Text variant="title2" style={styles.flex}>
              {t('exam.mockTitle')}
            </Text>
          </View>
          <Text variant="callout" color="textMuted" style={styles.mockBody}>
            {t('exam.mockBody')}
          </Text>
          <Button
            testID="exam-start"
            label={t('exam.start')}
            icon={Play}
            onPress={() => router.push({ pathname: '/session/prepare', params: { kind: 'mock' } })}
          />
        </Card>
      </Animated.View>

      {recommend ? (
        <Animated.View entering={FadeInDown.delay(80).duration(400)}>
          <Card>
            <Glow color={theme.info} opacity={0.08} />
            <View style={styles.mockHead}>
              <Icon icon={GraduationCap} color="info" />
              <Text variant="bodyStrong" color="info">
                {t('exam.assessmentTitle')}
              </Text>
            </View>
            <Text variant="callout" color="textMuted" style={styles.assessment}>
              {t('exam.assessmentBody')}
            </Text>
          </Card>
        </Animated.View>
      ) : null}

      {last ? (
        <Animated.View entering={FadeInDown.delay(140).duration(400)}>
          <Section title={t('exam.last')}>
            <Card onPress={() => router.push({ pathname: '/exam/result/[id]', params: { id: last.id } })} accessibilityLabel={t(`exam.outcome.${last.result}`)}>
              <View style={styles.lastRow}>
                <Icon icon={OUTCOME_STYLE[last.result].icon} size={28} color={OUTCOME_STYLE[last.result].color} />
                <View style={styles.flex}>
                  <Text variant="title3" color={OUTCOME_STYLE[last.result].color}>
                    {t(`exam.outcome.${last.result}`)}
                  </Text>
                  <Text variant="caption" color="textMuted">
                    {formatShortDate(last.createdAt)}
                  </Text>
                </View>
              </View>
              <View style={styles.chips}>
                <Chip tone="warning" label={t('session.minorCount', { count: last.minor })} />
                <Chip tone="danger" label={t('session.seriousCount', { count: last.serious })} />
              </View>
            </Card>
          </Section>
        </Animated.View>
      ) : (
        <EmptyState icon={ClipboardCheck} title={t('exam.none')} body={t('exam.noneBody')} />
      )}

      {data.mockExams.length > 1 ? (
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <Section title={t('exam.progress')} action={{ label: t('exam.history'), onPress: () => router.push('/exam/history') }}>
            <Card>
              <ScoreChart exams={data.mockExams} />
            </Card>
          </Section>
        </Animated.View>
      ) : data.mockExams.length === 1 ? (
        <Button label={t('exam.history')} icon={History} variant="secondary" onPress={() => router.push('/exam/history')} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: Space.sm },
  mockHead: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  mockIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  mockBody: { marginTop: Space.md, marginBottom: Space.xl },
  assessment: { marginTop: Space.sm },
  lastRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  chips: { flexDirection: 'row', gap: Space.sm, marginTop: Space.lg },
});

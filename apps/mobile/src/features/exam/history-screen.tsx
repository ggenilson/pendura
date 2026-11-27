import { mockScore } from '@pendura/shared';
import { router } from 'expo-router';
import { ClipboardCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card, EmptyState, ListDivider, ListRow, LoadingState, Screen, Section } from '@/components/kit';
import { OUTCOME_STYLE } from '@/features/exam/outcome';
import { ScoreChart } from '@/features/exam/score-chart';
import { useDashboard } from '@/hooks/use-data';
import { formatShortDate } from '@/lib/format';

/** Every mock exam, newest first, with the score chart (§4.6). */
export default function HistoryScreen() {
  const { t } = useTranslation();
  const { data, isPending } = useDashboard();
  if (isPending) return <LoadingState />;
  const exams = data?.mockExams ?? [];
  return (
    <Screen topInset={false}>
      {!exams.length ? (
        <EmptyState icon={ClipboardCheck} title={t('exam.none')} body={t('exam.noneBody')} />
      ) : (
        <>
          <Section title={t('exam.progress')}>
            <Card>
              <ScoreChart exams={exams} />
            </Card>
          </Section>
          <Section title={t('exam.history')}>
            <Card padded={false}>
              {exams.map((exam, index) => (
                <View key={exam.id}>
                  {index > 0 ? <ListDivider inset={60} /> : null}
                  <ListRow
                    icon={OUTCOME_STYLE[exam.result].icon}
                    iconColor={OUTCOME_STYLE[exam.result].color}
                    title={t(`exam.outcome.${exam.result}`)}
                    subtitle={`${formatShortDate(exam.createdAt)} · ${t('session.minorCount', { count: exam.minor })} · ${t('session.seriousCount', { count: exam.serious })}`}
                    value={String(mockScore(exam))}
                    onPress={() => router.push({ pathname: '/exam/result/[id]', params: { id: exam.id } })}
                  />
                </View>
              ))}
            </Card>
          </Section>
        </>
      )}
    </Screen>
  );
}


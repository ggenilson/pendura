import { CircleCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Icon, LoadingState, PressableScale, ProgressBar, Screen, Text } from '@/components/kit';
import { Radius, Space } from '@/constants/theme';
import { startQuiz } from '@/features/theory/theory-screen';
import { useTheoryOverview } from '@/features/theory/use-theory';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';

/** Fixed tests ("Testes fixos"): the same 30 questions each time, with the best score kept. */
export default function TestsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { data } = useTheoryOverview();
  if (!data) return <LoadingState />;
  return (
    <Screen topInset={false} testID="theory-tests">
      <View style={styles.grid}>
        {data.fixedTests.map((test) => (
          <PressableScale
            key={test.index}
            testID={`theory-test-${test.index + 1}`}
            onPress={() => {
              haptics.tap();
              startQuiz('fixed', { test: test.index });
            }}
            accessibilityRole="button"
            accessibilityLabel={`${t('theory.testN', { n: test.index + 1 })}, ${test.best === null ? t('theory.notTaken') : t('theory.bestScore', { best: test.best, total: test.size })}`}
            style={[styles.tile, { backgroundColor: theme.surface, borderColor: test.passed ? theme.success : theme.border }]}>
            <View style={styles.row}>
              <Text variant="title3">{t('theory.testN', { n: test.index + 1 })}</Text>
              {test.passed ? <Icon icon={CircleCheck} size={18} color="success" /> : null}
            </View>
            <Text variant="caption" color="textMuted">
              {test.best === null ? t('theory.notTaken') : t('theory.bestScore', { best: test.best, total: test.size })}
            </Text>
            <ProgressBar progress={test.best === null ? 0 : test.best / test.size} height={4} color={test.passed ? theme.success : theme.accent} />
          </PressableScale>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md },
  tile: { flexBasis: '47%', flexGrow: 1, borderWidth: 1.5, borderRadius: Radius.card, padding: Space.lg, gap: Space.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

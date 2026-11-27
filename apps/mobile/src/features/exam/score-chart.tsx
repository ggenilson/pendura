import { mockScore } from '@pendura/shared';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { Text } from '@/components/kit';
import { Space } from '@/constants/theme';
import { OUTCOME_STYLE } from '@/features/exam/outcome';
import { useTheme } from '@/hooks/use-theme';
import type { MockExam } from '@/models/session';

/** Mock exam scores, oldest to newest, as bars coloured by outcome (with the score on top). */
export function ScoreChart({ exams, height = 120 }: { exams: MockExam[]; height?: number }) {
  const theme = useTheme();
  const recent = exams.slice(0, 8).reverse();
  return (
    <View style={[styles.chart, { height: height + 28 }]} accessibilityRole="image" accessibilityLabel={recent.map((e) => mockScore(e)).join(', ')}>
      <View style={[styles.baseline, { backgroundColor: theme.border, top: height + 4 }]} />
      {recent.map((exam, index) => {
        const score = mockScore(exam);
        const color = theme[OUTCOME_STYLE[exam.result].color];
        return (
          <View key={exam.id} style={styles.column}>
            <Text variant="captionStrong" color="textMuted">
              {score}
            </Text>
            <Animated.View
              entering={FadeInUp.delay(index * 70).springify().damping(18)}
              style={[styles.bar, { height: Math.max(6, (score / 100) * height), backgroundColor: color }]}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: Space.sm, paddingBottom: 24 },
  baseline: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth },
  column: { flex: 1, alignItems: 'center', gap: Space.xs, maxWidth: 40 },
  bar: { width: '100%', borderRadius: 8, borderCurve: 'continuous' },
});

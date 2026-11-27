import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Card, LoadingState, Screen, Text } from '@/components/kit';
import { Space } from '@/constants/theme';
import { ACHIEVEMENT_ICONS } from '@/features/theory/theory-icons';
import { Badge } from '@/features/theory/theory-screen';
import { useTheoryOverview } from '@/features/theory/use-theory';
import { formatDate } from '@/lib/format';

/** The badge shelf. */
export default function AchievementsScreen() {
  const { t } = useTranslation();
  const { data } = useTheoryOverview();
  if (!data) return <LoadingState />;
  return (
    <Screen topInset={false} testID="theory-achievements">
      {data.achievements.map((a) => (
        <Card key={a.id}>
          <View style={styles.row}>
            <Badge id={a.id as keyof typeof ACHIEVEMENT_ICONS} unlocked={Boolean(a.unlockedAt)} />
            <View style={styles.flex}>
              <Text variant="bodyStrong" color={a.unlockedAt ? 'text' : 'textMuted'}>
                {t(`theory.achievements.${a.id}.name`)}
              </Text>
              <Text variant="callout" color="textMuted">
                {t(`theory.achievements.${a.id}.body`)}
              </Text>
              <Text variant="caption" color={a.unlockedAt ? 'accentText' : 'textFaint'}>
                {a.unlockedAt ? formatDate(a.unlockedAt) : t('theory.locked')}
              </Text>
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
});

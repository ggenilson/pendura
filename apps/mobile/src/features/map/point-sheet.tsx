import { router, useLocalSearchParams } from 'expo-router';
import { CircleAlert, Lightbulb, Milestone } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Chip, EmptyState, Icon, Text } from '@/components/kit';
import { Gutter, Space } from '@/constants/theme';
import { POINT_STYLE } from '@/features/map/point-types';
import { useLearner } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';
import { examCenterRepository } from '@/repositories/exam-center-repository';

/** A critical point: type, description, tip and the related stage (§4.4). */
export default function PointSheet() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: learner } = useLearner();
  const center = examCenterRepository.byId(learner?.examCenterId ?? null);
  const point = center?.points.find((p) => p.id === id);
  if (!point) return <EmptyState icon={CircleAlert} title={t('errors.notFound')} />;
  const s = POINT_STYLE[point.type];

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + Space.lg }]} testID="point-sheet">
      <View style={styles.head}>
        <View style={[styles.badge, { backgroundColor: theme[s.color] }]}>
          <Icon icon={s.icon} size={24} color="onAccent" strokeWidth={2.4} />
        </View>
        <View style={styles.flex}>
          <Text variant="eyebrow" color={s.color === 'accent' ? 'accentText' : s.color}>
            {t(`map.types.${point.type}`)}
          </Text>
          <Text variant="title2">{point.name}</Text>
        </View>
      </View>
      <Text color="textMuted">{point.description}</Text>
      <Card>
        <View style={styles.tipHead}>
          <Icon icon={Lightbulb} size={18} color="accentText" />
          <Text variant="eyebrow" color="accentText">
            {t('map.tip')}
          </Text>
        </View>
        <Text>{point.tip}</Text>
      </Card>
      {center?.placeholder ? <Chip tone="warning" label={t('common.placeholderData')} /> : null}
      <Button
        variant="secondary"
        icon={Milestone}
        label={t('map.relatedStage', { n: point.stage })}
        onPress={() => {
          router.back();
          router.push({ pathname: '/plan/[stageId]', params: { stageId: String(point.stage) } });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheet: { paddingHorizontal: Gutter, paddingTop: Space.xxl, gap: Space.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.lg },
  badge: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  tipHead: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, marginBottom: Space.sm },
});

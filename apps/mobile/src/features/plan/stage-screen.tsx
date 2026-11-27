import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { CircleAlert, CircleCheck, Dumbbell, Eye, Flag, Lightbulb, LockOpen, Play, Target } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Button,
  Card,
  Chip,
  Confetti,
  EmptyState,
  Glow,
  Icon,
  LoadingState,
  Screen,
  Text,
  type IconComponent,
} from '@/components/kit';
import { Font, Space, type ThemeColor } from '@/constants/theme';
import { stageById, type Stage } from '@/content/stages';
import { stageStatus } from '@/features/plan/stage-status';
import { useDashboard, useRefreshAll } from '@/hooks/use-data';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { formatDate } from '@/lib/format';
import { progressRepository } from '@/repositories/progress-repository';

export default function StageScreen() {
  const { t } = useTranslation();
  const { stageId } = useLocalSearchParams<{ stageId: string }>();
  const stage = stageById(Number(stageId));
  const { data } = useDashboard();
  if (!stage) return <EmptyState icon={CircleAlert} title={t('errors.notFound')} />;
  if (!data) return <LoadingState />;
  return <StageDetail stage={stage} />;
}

function StageDetail({ stage }: { stage: Stage }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { data } = useDashboard();
  const refreshAll = useRefreshAll();
  const [celebrate, setCelebrate] = useState(false);
  const status = data ? stageStatus(data, stage.id) : 'locked';
  const row = data?.progress.find((p) => p.stage === stage.id);

  const complete = useMutation({
    mutationFn: () => progressRepository.complete(stage.id),
    onSuccess: async () => {
      haptics.success();
      setCelebrate(true);
      await refreshAll();
    },
  });
  const unlock = useMutation({
    mutationFn: () => progressRepository.unlock(stage.id),
    onSuccess: async () => {
      haptics.success();
      await refreshAll();
    },
  });

  const confirmComplete = () =>
    Alert.alert(t('stage.completeTitle'), t('stage.completeBody', { criterion: stage.advance }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('stage.completeConfirm'), onPress: () => complete.mutate() },
    ]);
  const confirmUnlock = () =>
    Alert.alert(t('stage.unlockTitle'), t('stage.unlockBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('stage.unlockConfirm'), onPress: () => unlock.mutate() },
    ]);

  return (
    <View style={styles.flex}>
      <Screen topInset={false} contentStyle={{ paddingTop: insets.top + 56 }} testID="stage-detail">
        <Animated.View entering={FadeInDown.duration(400)} style={styles.hero}>
          <Glow cx="10%" cy="0%" r="100%" opacity={0.08} />
          <Text style={[styles.bigNumber, { color: theme.surfaceRaised }]} accessible={false}>
            {stage.id}
          </Text>
          <View style={styles.heroText}>
            <Text variant="eyebrow" color="accentText">
              {t('stage.eyebrow', { n: stage.id })}
            </Text>
            <Text variant="title1" accessibilityRole="header">
              {stage.title}
            </Text>
            <Text color="textMuted">{stage.focus}</Text>
            <View style={styles.chips}>
              <Chip label={t('stage.recommended', { count: stage.sessions })} />
              {status === 'done' && row?.completedAt ? (
                <Chip tone="success" icon={CircleCheck} label={t('stage.completedOn', { date: formatDate(row.completedAt) })} />
              ) : null}
              {!stage.free ? <Chip tone="accent" label={t('plan.premium')} /> : null}
            </View>
          </View>
        </Animated.View>

        <Block index={1} icon={Target} title={t('stage.goal')}>
          <Text>{stage.goal}</Text>
        </Block>

        <Animated.View entering={FadeInDown.delay(140).duration(400)}>
          <Card glow>
            <View style={styles.blockHead}>
              <Icon icon={Flag} size={18} color="accentText" />
              <Text variant="eyebrow" color="accentText">
                {t('stage.advance')}
              </Text>
            </View>
            <Text variant="title3">{stage.advance}</Text>
          </Card>
        </Animated.View>

        <Block index={3} icon={Eye} title={t('stage.watch')}>
          <Bullets items={stage.watch} color="accent" />
        </Block>
        <Block index={4} icon={Dumbbell} title={t('stage.exercises')}>
          <Bullets items={stage.exercises} color="info" numbered />
        </Block>
        <Block index={5} icon={CircleAlert} title={t('stage.mistakes')}>
          <Bullets items={stage.mistakes} color="warning" />
        </Block>
        <Block index={6} icon={Lightbulb} title={t('stage.tutorTips')}>
          <Bullets items={stage.tutorTips} color="success" />
        </Block>

        <View style={styles.actions}>
          {status === 'locked' ? (
            <Button label={t('stage.unlock')} icon={LockOpen} variant="secondary" loading={unlock.isPending} onPress={confirmUnlock} />
          ) : (
            <>
              <Button
                testID="stage-practise"
                label={t('stage.practise')}
                icon={Play}
                onPress={() => router.push({ pathname: '/session/prepare', params: { stage: String(stage.id) } })}
              />
              {status !== 'done' ? (
                <Button
                  testID="stage-complete"
                  label={t('stage.complete')}
                  icon={CircleCheck}
                  variant="secondary"
                  loading={complete.isPending}
                  onPress={confirmComplete}
                />
              ) : null}
            </>
          )}
          <Text variant="caption" color="textFaint" align="center">
            {t('plan.draftNotice')}
          </Text>
        </View>
      </Screen>
      <Confetti play={celebrate} />
    </View>
  );
}

function Block({ index, icon, title, children }: { index: number; icon: IconComponent; title: string; children: ReactNode }) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 70).duration(400)}>
      <Card>
        <View style={styles.blockHead}>
          <Icon icon={icon} size={18} color="textMuted" />
          <Text variant="eyebrow" color="textMuted" accessibilityRole="header">
            {title}
          </Text>
        </View>
        {children}
      </Card>
    </Animated.View>
  );
}

function Bullets({ items, color, numbered }: { items: string[]; color: ThemeColor; numbered?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.bullets}>
      {items.map((item, index) => (
        <View key={item} style={styles.bulletRow}>
          {numbered ? (
            <View style={[styles.number, { backgroundColor: theme.surfaceRaised }]}>
              <Text variant="captionStrong" color={color}>
                {index + 1}
              </Text>
            </View>
          ) : (
            <View style={[styles.dot, { backgroundColor: theme[color] }]} />
          )}
          <Text variant="callout" style={styles.flex}>
            {item}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { minHeight: 180, justifyContent: 'flex-end' },
  bigNumber: { position: 'absolute', right: -8, top: -36, fontFamily: Font.display, fontSize: 200, lineHeight: 210, letterSpacing: -10 },
  heroText: { gap: Space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm, marginTop: Space.sm },
  blockHead: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, marginBottom: Space.md },
  bullets: { gap: Space.md },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.md },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
  number: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  actions: { gap: Space.md },
});

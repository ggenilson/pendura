import { isPeakHour, STAGE_COUNT, type StageNumber } from '@pendura/shared';
import * as Battery from 'expo-battery';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { BatteryLow, Clock, MapPin, Route as RouteIcon, ShieldCheck, Smartphone, SquareUserRound, Volume2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Chip, Icon, IconButton, ListDivider, ListRow, OptionCard, Text, type IconComponent } from '@/components/kit';
import { StorageKey } from '@/constants/storage-keys';
import { Gutter, Space } from '@/constants/theme';
import { PRE_DRIVE_CHECKLIST, stageById, type ChecklistItem } from '@/content/stages';
import { stageStatus } from '@/features/plan/stage-status';
import { useStartSession } from '@/features/session/use-start-session';
import { useDashboard, useExamCenter } from '@/hooks/use-data';
import { currentLocale } from '@/i18n';
import { useTheme } from '@/hooks/use-theme';
import { isApiError } from '@/lib/api-error';
import { deviceStorage } from '@/lib/device-storage';
import { errorMessage } from '@/lib/error-messages';

const CHECK_ICONS: Record<ChecklistItem, IconComponent> = {
  phone: Smartphone,
  mirrors: SquareUserRound,
  seatbelt: ShieldCheck,
};

/** Before driving (§4.5): stage, warnings, and the 3-item checklist. */
export default function PrepareScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ stage?: string; kind?: string; route?: string }>();
  const kind = params.kind === 'mock' ? 'mock' : 'practice';
  const { data } = useDashboard();
  const initialStage = Number(params.stage) || data?.learner.currentStage || 1;
  const [stage, setStage] = useState<StageNumber>(Math.min(STAGE_COUNT, Math.max(1, initialStage)) as StageNumber);
  const [checked, setChecked] = useState<Record<ChecklistItem, boolean>>({ phone: false, mirrors: false, seatbelt: false });
  const [battery, setBattery] = useState<number | null>(null);
  const center = useExamCenter(data?.learner.examCenterId);
  const route = kind === 'practice' && params.route ? (center?.routes.find((r) => r.id === params.route) ?? null) : null;
  const [voice, setVoice] = useState(() => deviceStorage.read<boolean>(StorageKey.VOICE_CUES) ?? true);
  const toggleVoice = (on: boolean) => {
    setVoice(on);
    deviceStorage.write(StorageKey.VOICE_CUES, on);
  };
  const start = useStartSession();
  const info = stageById(stage);
  const peak = isPeakHour();
  const allChecked = PRE_DRIVE_CHECKLIST.every((item) => checked[item]);

  useEffect(() => {
    void Battery.getBatteryLevelAsync()
      .then((level) => setBattery(level >= 0 ? Math.round(level * 100) : null))
      .catch(() => setBattery(null));
  }, []);

  const go = () =>
    start.mutate(
      { kind, stage: kind === 'mock' ? 8 : stage, routeId: route?.id ?? null, voice: Boolean(route) && voice },
      { onSuccess: () => router.replace(kind === 'mock' ? '/exam/run' : '/session/drive') },
    );

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <View style={[styles.top, { paddingTop: Space.lg }]}>
        <Text variant="title2" accessibilityRole="header" style={styles.flex}>
          {kind === 'mock' ? t('session.mockTitle') : t('session.prepareTitle')}
        </Text>
        <IconButton icon={X} label={t('common.close')} onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {kind === 'mock' ? (
          <Card glow>
            <Text variant="callout">{t('session.mockIntro')}</Text>
          </Card>
        ) : (
          <View style={styles.block}>
            <Text variant="eyebrow" color="textMuted">
              {t('session.stage')}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stageChips}>
              {Array.from({ length: STAGE_COUNT }, (_, i) => (i + 1) as StageNumber).map((s) => {
                const open = data ? stageStatus(data, s) !== 'locked' : s === 1;
                return open ? (
                  <Chip key={s} testID={`prepare-stage-${s}`} label={String(s)} selected={s === stage} onPress={() => setStage(s)} />
                ) : null;
              })}
            </ScrollView>
            {info ? (
              <Card>
                <Text variant="title3">{info.title}</Text>
                <Text variant="callout" color="textMuted">
                  {info.goal}
                </Text>
              </Card>
            ) : null}
          </View>
        )}

        {route ? (
          <View style={styles.block} testID="prepare-route">
            <Text variant="eyebrow" color="textMuted">
              {t('session.route')}
            </Text>
            <Card padded={false}>
              <ListRow
                icon={RouteIcon}
                title={route.name}
                subtitle={t('map.routeMeta', {
                  km: (route.distanceM / 1000).toLocaleString(currentLocale(), { maximumFractionDigits: 1 }),
                  min: Math.round(route.durationS / 60),
                  points: route.pointIds.length,
                })}
              />
              <ListDivider />
              <ListRow
                icon={Volume2}
                title={t('session.voiceCues')}
                subtitle={t('session.voiceCuesHint')}
                trailing={
                  <Switch
                    testID="prepare-voice"
                    value={voice}
                    onValueChange={toggleVoice}
                    trackColor={{ true: theme.accent, false: theme.surfaceRaised }}
                    accessibilityLabel={t('session.voiceCues')}
                  />
                }
              />
            </Card>
          </View>
        ) : null}

        {peak ? <Warning icon={Clock} text={t('session.peak')} /> : null}
        {battery !== null && battery < 20 ? <Warning icon={BatteryLow} text={t('session.battery', { level: battery })} /> : null}

        <View style={styles.block}>
          <Text variant="eyebrow" color="textMuted">
            {t('session.checklist')}
          </Text>
          {PRE_DRIVE_CHECKLIST.map((item) => (
            <OptionCard
              key={item}
              testID={`check-${item}`}
              icon={CHECK_ICONS[item]}
              title={t(`session.checklistItems.${item}`)}
              selected={checked[item]}
              onPress={() => setChecked((c) => ({ ...c, [item]: !c[item] }))}
            />
          ))}
        </View>

        <View style={styles.permission}>
          <Icon icon={MapPin} size={16} color="textFaint" />
          <Text variant="caption" color="textFaint" style={styles.flex}>
            {t('session.permissionBody')}
          </Text>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + Space.md }]}>
        {start.error ? (
          <View style={styles.errorRow}>
            <Text variant="callout" color="danger" style={styles.flex}>
              {errorMessage(start.error, t)}
            </Text>
            {isApiError(start.error, 'LOCATION_DENIED') ? (
              <Button size="small" variant="secondary" label={t('common.openSettings')} onPress={() => void Linking.openSettings()} />
            ) : null}
          </View>
        ) : null}
        <Button testID="prepare-start" label={t('session.start')} disabled={!allChecked} loading={start.isPending} onPress={go} />
      </View>
    </View>
  );
}

function Warning({ icon, text }: { icon: IconComponent; text: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.warning, { backgroundColor: theme.warningSoft }]}>
      <Icon icon={icon} size={20} color="warning" />
      <Text variant="callout" style={styles.flex}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Gutter, paddingBottom: Space.md },
  content: { paddingHorizontal: Gutter, paddingBottom: Space.xxl, gap: Space.xxl },
  block: { gap: Space.md },
  stageChips: { gap: Space.sm, paddingVertical: Space.xs },
  warning: { flexDirection: 'row', alignItems: 'center', gap: Space.md, padding: Space.lg, borderRadius: 16 },
  permission: { flexDirection: 'row', gap: Space.sm, alignItems: 'flex-start' },
  footer: { paddingHorizontal: Gutter, paddingTop: Space.md, gap: Space.md },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
});

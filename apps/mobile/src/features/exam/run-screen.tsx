import { ERROR_CATEGORIES, type ErrorCategory, type Severity } from '@pendura/shared';
import { router } from 'expo-router';
import { OctagonX, Undo2 } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, PressableScale, Text } from '@/components/kit';
import { Font, Gutter, Radius, Space, TutorTouch } from '@/constants/theme';
import { useDriveStore } from '@/features/session/drive-store';
import { useElapsed, useEndSession, useLiveSession } from '@/features/session/use-live-session';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { formatClock, formatKm } from '@/lib/format';
import { sessionRepository } from '@/repositories/session-repository';

/**
 * The mock exam, in Tutor Mode (§4.6): the tutor rides as passenger and taps Minor or Serious
 * per category. Targets ≥56 pt, counters always visible, plain language.
 */
export default function RunScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const sessionId = useDriveStore((s) => s.sessionId);
  const startedAt = useDriveStore((s) => s.startedAt);
  const distanceM = useDriveStore((s) => s.distanceM);
  const errors = useDriveStore((s) => s.errors);
  const removeError = useDriveStore((s) => s.removeError);
  const elapsed = useElapsed(startedAt);
  const endSession = useEndSession();
  useLiveSession();

  useEffect(() => {
    if (!sessionId && !endSession.isPending && !endSession.isSuccess) router.replace('/(tabs)/exam');
  }, [sessionId, endSession.isPending, endSession.isSuccess]);

  if (!sessionId) return <View style={[styles.flex, { backgroundColor: theme.bg }]} />;

  const minor = errors.filter((e) => e.severity === 'minor').length;
  const serious = errors.length - minor;

  const end = () => {
    haptics.thump();
    Alert.alert(t('session.endTitle'), t('session.endBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('session.endConfirm'), onPress: () => endSession.mutate({ sessionId }) },
    ]);
  };

  const undo = async () => {
    const last = errors[errors.length - 1];
    if (!last) return;
    await sessionRepository.undoError(last.id);
    removeError(last.id);
    haptics.select();
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg, paddingTop: insets.top + Space.sm }]} testID="exam-run">
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <View style={styles.flex}>
          <Text style={[styles.clock, { color: theme.text }]} maxFontSizeMultiplier={1.1}>
            {formatClock(elapsed)}
          </Text>
          <Text variant="callout" color="textMuted">
            {formatKm(distanceM / 1000)} {t('common.km')}
          </Text>
        </View>
        <View style={styles.totals}>
          <View style={[styles.total, { backgroundColor: theme.warningSoft }]}>
            <Text style={[styles.totalNumber, { color: theme.warning }]}>{minor}</Text>
            <Text variant="captionStrong" color="warning">
              {t('session.minor')}
            </Text>
          </View>
          <View style={[styles.total, { backgroundColor: theme.dangerSoft }]}>
            <Text style={[styles.totalNumber, { color: theme.danger }]}>{serious}</Text>
            <Text variant="captionStrong" color="danger">
              {t('session.serious')}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <Text variant="callout" color="textMuted">
          {t('exam.runHint')}
        </Text>
        {ERROR_CATEGORIES.map((category) => (
          <CategoryCounter key={category} category={category} />
        ))}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Space.md, borderTopColor: theme.border }]}>
        <PressableScale
          onPress={() => void undo()}
          disabled={!errors.length}
          accessibilityRole="button"
          accessibilityLabel={t('session.undo')}
          style={[styles.undo, { backgroundColor: theme.surfaceRaised, opacity: errors.length ? 1 : 0.4 }]}>
          <Icon icon={Undo2} size={24} />
        </PressableScale>
        <PressableScale
          testID="exam-end"
          onPress={end}
          accessibilityRole="button"
          accessibilityLabel={t('session.end')}
          style={[styles.end, { backgroundColor: theme.text }]}>
          <Icon icon={OctagonX} size={22} tint={theme.bg} />
          <Text style={[styles.endText, { color: theme.bg }]}>{t('session.end')}</Text>
        </PressableScale>
      </View>
    </View>
  );
}

function CategoryCounter({ category }: { category: ErrorCategory }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const sessionId = useDriveStore((s) => s.sessionId);
  const position = useDriveStore((s) => s.position);
  const errors = useDriveStore((s) => s.errors);
  const addError = useDriveStore((s) => s.addError);
  const minor = errors.filter((e) => e.category === category && e.severity === 'minor').length;
  const serious = errors.filter((e) => e.category === category && e.severity === 'serious').length;
  const label = t(`categories.${category}`);

  const log = async (severity: Severity) => {
    if (!sessionId) return;
    if (severity === 'serious') haptics.error();
    else haptics.warning();
    const id = await sessionRepository.logError(sessionId, category, severity, position);
    addError({ id, category, severity });
  };

  return (
    <View style={[styles.row, { backgroundColor: theme.surface, borderColor: serious ? theme.danger : theme.border }]}>
      <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
      <View style={styles.buttons}>
        <PressableScale
          testID={`mock-${category}-minor`}
          onPress={() => void log('minor')}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${t('session.minor')}, ${minor}`}
          style={[styles.severity, { backgroundColor: theme.warningSoft }]}>
          <Text style={[styles.severityText, { color: theme.warning }]}>{t('session.minor')}</Text>
          <Text style={[styles.count, { color: theme.warning }]}>{minor}</Text>
        </PressableScale>
        <PressableScale
          testID={`mock-${category}-serious`}
          onPress={() => void log('serious')}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${t('session.serious')}, ${serious}`}
          style={[styles.severity, { backgroundColor: theme.dangerSoft }]}>
          <Text style={[styles.severityText, { color: theme.danger }]}>{t('session.serious')}</Text>
          <Text style={[styles.count, { color: theme.danger }]}>{serious}</Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingHorizontal: Gutter, paddingBottom: Space.lg, borderBottomWidth: StyleSheet.hairlineWidth },
  clock: { fontFamily: Font.display, fontSize: 40, lineHeight: 44, letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  totals: { flexDirection: 'row', gap: Space.sm },
  total: { width: 72, paddingVertical: Space.sm, borderRadius: Radius.button, alignItems: 'center' },
  totalNumber: { fontFamily: Font.display, fontSize: 28, lineHeight: 32, fontVariant: ['tabular-nums'] },
  list: { paddingHorizontal: Gutter, paddingVertical: Space.lg, gap: Space.md },
  row: { borderRadius: Radius.card, borderWidth: 1.5, padding: Space.md, gap: Space.md },
  rowLabel: { fontFamily: Font.semiBold, fontSize: 18, lineHeight: 24, paddingHorizontal: Space.xs },
  buttons: { flexDirection: 'row', gap: Space.sm },
  severity: {
    flex: 1,
    minHeight: TutorTouch + 4,
    borderRadius: Radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
  },
  severityText: { fontFamily: Font.semiBold, fontSize: 18, lineHeight: 24 },
  count: { fontFamily: Font.display, fontSize: 24, lineHeight: 30, fontVariant: ['tabular-nums'] },
  footer: { flexDirection: 'row', gap: Space.md, paddingHorizontal: Gutter, paddingTop: Space.md, borderTopWidth: StyleSheet.hairlineWidth },
  undo: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  end: { flex: 1, height: 64, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space.sm },
  endText: { fontFamily: Font.semiBold, fontSize: 20, lineHeight: 26 },
});

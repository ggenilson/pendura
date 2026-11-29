import { router } from 'expo-router';
import { Flag, Lock, MapPin, Navigation, OctagonX, Square } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, PressableScale, Text } from '@/components/kit';
import { DriveColors, Font, Gutter, Radius, Space } from '@/constants/theme';
import { useDriveStore, useIsMoving } from '@/features/session/drive-store';
import { LogErrorPanel } from '@/features/session/log-error-panel';
import { useElapsed, useEndSession, useLiveSession } from '@/features/session/use-live-session';
import { useRouteGuide } from '@/features/session/use-route-guide';
import { haptics } from '@/hooks/use-haptics';
import { formatClock, formatKm } from '@/lib/format';
import { sessionRepository } from '@/repositories/session-repository';

/**
 * Drive Mode (§4.5, §6.7): pitch black, three elements, huge type. While the car moves only
 * "Log mistake" and "End" are reachable — the rest of the app is out of reach by design.
 */
export default function DriveScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const sessionId = useDriveStore((s) => s.sessionId);
  const startedAt = useDriveStore((s) => s.startedAt);
  const distanceM = useDriveStore((s) => s.distanceM);
  const speedKmh = useDriveStore((s) => s.speedKmh);
  const errors = useDriveStore((s) => s.errors);
  const removeError = useDriveStore((s) => s.removeError);
  const moving = useIsMoving();
  const elapsed = useElapsed(startedAt);
  const endSession = useEndSession();
  useLiveSession();
  const guide = useRouteGuide();

  const last = errors[errors.length - 1];
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const [logging, setLogging] = useState(false);
  const showToast = Boolean(last) && last?.id !== dismissedId;
  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(() => setDismissedId(last.id), 4000);
    return () => clearTimeout(timer);
  }, [last]);

  useEffect(() => {
    // Opened without a session (app restarted): nothing to drive.
    if (!sessionId && !endSession.isPending && !endSession.isSuccess) router.replace('/(tabs)');
  }, [sessionId, endSession.isPending, endSession.isSuccess]);

  if (!sessionId) return <View style={styles.screen} />;

  const confirmEnd = () => {
    haptics.thump();
    const noData = distanceM < 50 && errors.length === 0;
    Alert.alert(t('session.endTitle'), t('session.endBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      ...(noData
        ? [{ text: t('session.discard'), style: 'destructive' as const, onPress: () => endSession.mutate({ sessionId, discard: true }) }]
        : []),
      { text: t('session.endConfirm'), onPress: () => endSession.mutate({ sessionId }) },
    ]);
  };

  const undo = async () => {
    if (!last) return;
    await sessionRepository.undoError(last.id);
    removeError(last.id);
    haptics.select();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + Space.md, paddingBottom: insets.bottom + Space.lg }]} testID="drive">
      <View style={styles.status}>
        <View style={[styles.pill, { backgroundColor: moving ? 'rgba(245,185,61,0.14)' : DriveColors.surface }]}>
          <Icon icon={moving ? Navigation : Square} size={14} tint={moving ? DriveColors.accent : DriveColors.textMuted} />
          <Text style={[styles.pillText, { color: moving ? DriveColors.accent : DriveColors.textMuted }]}>
            {moving ? t('session.moving') : t('session.stopped')}
            {speedKmh !== null ? ` · ${Math.round(speedKmh)} ${t('common.kmh')}` : ''}
          </Text>
        </View>
        {errors.length ? (
          <Text style={styles.errorCount}>{t('session.errorsLogged', { count: errors.length })}</Text>
        ) : null}
      </View>

      {/* 1. Time and distance */}
      <View style={styles.center}>
        <View
          accessible
          accessibilityLabel={`${t('session.elapsed')} ${formatClock(elapsed)}, ${t('session.distance')} ${formatKm(distanceM / 1000)} ${t('common.km')}`}
          style={styles.readout}>
          <Text style={styles.clock} maxFontSizeMultiplier={1}>
            {formatClock(elapsed)}
          </Text>
          <View style={styles.kmRow}>
            <Text style={styles.km} maxFontSizeMultiplier={1}>
              {formatKm(distanceM / 1000)}
            </Text>
            <Text style={styles.kmUnit}>{t('common.km')}</Text>
          </View>
        </View>
        {guide ? (
          <View
            testID="drive-next-point"
            accessible
            accessibilityLiveRegion="polite"
            accessibilityLabel={
              `${guide.next ? t('session.nextPoint') : t('session.routeDone', { count: guide.total })} · ${guide.reached}/${guide.total}` +
              (guide.next ? `: ${t(`map.types.${guide.next.point.type}`)}` : '')
            }
            style={styles.next}>
            <View style={styles.nextHead}>
              <Icon icon={MapPin} size={14} tint={DriveColors.textMuted} />
              <Text style={styles.nextLabel}>
                {guide.next ? t('session.nextPoint') : t('session.routeDone', { count: guide.total })}
                {` · ${guide.reached}/${guide.total}`}
              </Text>
            </View>
            {guide.next ? (
              <Text style={styles.nextText} numberOfLines={1}>
                {t(`map.types.${guide.next.point.type}`)}
                {guide.next.distanceM !== null ? ` · ${formatDistance(guide.next.distanceM, t('common.km'))}` : ''}
              </Text>
            ) : null}
          </View>
        ) : null}
        {moving ? (
          <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.lockRow} accessibilityLiveRegion="polite">
            <Icon icon={Lock} size={14} tint={DriveColors.textMuted} />
            <Text style={styles.lockText}>{t('session.lockedHint')}</Text>
          </Animated.View>
        ) : null}
      </View>

      {showToast && last ? (
        <Animated.View entering={FadeInUp.springify()} exiting={FadeOut} style={styles.toast}>
          <Text style={styles.toastText} numberOfLines={1}>
            {t('session.logged', { category: t(`categories.${last.category}`) })}
          </Text>
          <PressableScale onPress={() => void undo()} accessibilityRole="button" accessibilityLabel={t('session.undo')} style={styles.undo}>
            <Text style={styles.undoText}>{t('session.undo')}</Text>
          </PressableScale>
        </Animated.View>
      ) : null}

      {/* 2. Log mistake — the tutor's big button */}
      <PressableScale
        testID="drive-log"
        scaleTo={0.97}
        onPress={() => {
          haptics.thump();
          setLogging(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={t('session.logMistake')}
        style={styles.logButton}>
        <Icon icon={Flag} size={32} tint={DriveColors.bg} strokeWidth={2.4} />
        <Text style={styles.logText}>{t('session.logMistake')}</Text>
      </PressableScale>

      {/* 3. End */}
      <PressableScale
        testID="drive-end"
        onPress={confirmEnd}
        disabled={endSession.isPending}
        accessibilityRole="button"
        accessibilityLabel={t('session.end')}
        style={styles.endButton}>
        <Icon icon={OctagonX} size={24} tint={DriveColors.text} />
        <Text style={styles.endText}>{t('session.end')}</Text>
      </PressableScale>

      {logging ? <LogErrorPanel onClose={() => setLogging(false)} /> : null}
    </View>
  );
}

/** "350 m" up close, "1,2 km" further away. */
function formatDistance(m: number, km: string) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${formatKm(m / 1000)} ${km}`;
}

const styles = StyleSheet.create({
  next: { alignItems: 'center', gap: Space.xs, marginTop: Space.xl, paddingHorizontal: Space.lg },
  nextHead: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  nextLabel: { fontFamily: Font.medium, fontSize: 15, lineHeight: 20, color: DriveColors.textMuted },
  nextText: { fontFamily: Font.semiBold, fontSize: 24, lineHeight: 30, color: DriveColors.text },
  screen: { flex: 1, backgroundColor: DriveColors.bg, paddingHorizontal: Gutter },
  status: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.md, height: 32, borderRadius: Radius.chip },
  pillText: { fontFamily: Font.semiBold, fontSize: 15, lineHeight: 20 },
  errorCount: { fontFamily: Font.semiBold, fontSize: 15, lineHeight: 20, color: DriveColors.warning },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Space.sm },
  clock: { fontFamily: Font.display, fontSize: 96, lineHeight: 100, letterSpacing: -4, color: DriveColors.text, fontVariant: ['tabular-nums'] },
  readout: { alignItems: 'center', gap: Space.sm },
  kmRow: { flexDirection: 'row', alignItems: 'baseline', gap: Space.sm },
  km: { fontFamily: Font.displayMedium, fontSize: 48, lineHeight: 54, letterSpacing: -1.5, color: DriveColors.textMuted, fontVariant: ['tabular-nums'] },
  kmUnit: { fontFamily: Font.displayMedium, fontSize: 24, lineHeight: 30, color: DriveColors.textMuted },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, marginTop: Space.lg },
  lockText: { fontFamily: Font.medium, fontSize: 15, lineHeight: 20, color: DriveColors.textMuted },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    backgroundColor: DriveColors.surface,
    borderRadius: Radius.card,
    paddingLeft: Space.lg,
    marginBottom: Space.md,
  },
  toastText: { flex: 1, fontFamily: Font.medium, fontSize: 17, lineHeight: 22, color: DriveColors.text },
  undo: { paddingHorizontal: Space.lg, height: 56, justifyContent: 'center' },
  undoText: { fontFamily: Font.semiBold, fontSize: 17, lineHeight: 22, color: DriveColors.accent },
  logButton: {
    height: 128,
    borderRadius: 28,
    borderCurve: 'continuous',
    backgroundColor: DriveColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Space.md,
  },
  logText: { fontFamily: Font.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, color: DriveColors.bg },
  endButton: {
    marginTop: Space.md,
    height: 72,
    borderRadius: 22,
    borderCurve: 'continuous',
    backgroundColor: DriveColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Space.sm,
  },
  endText: { fontFamily: Font.semiBold, fontSize: 22, lineHeight: 28, color: DriveColors.text },
});

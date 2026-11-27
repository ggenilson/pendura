import { ERROR_CATEGORIES, type ErrorCategory, type Severity } from '@pendura/shared';
import { UserRoundCheck, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, IconButton, OptionCard, PressableScale, Text } from '@/components/kit';
import { Font, Gutter, Radius, Space, TutorTouch } from '@/constants/theme';
import { useDriveStore, useIsMoving } from '@/features/session/drive-store';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { sessionRepository } from '@/repositories/session-repository';

/**
 * Log a mistake (§4.5), as a panel inside Drive Mode so it opens instantly. When stopped it
 * shows the categories straight away; while moving, only after the tutor confirms they are the
 * passenger. Stores the GPS position where it happened.
 */
export function LogErrorPanel({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const moving = useIsMoving();
  const passengerConfirmed = useDriveStore((s) => s.passengerConfirmed);
  const confirmPassenger = useDriveStore((s) => s.confirmPassenger);
  const [confirming, setConfirming] = useState(false);
  const needsConfirm = moving && !passengerConfirmed;

  return (
    <View style={StyleSheet.absoluteFill} testID="log-error">
      <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(160)} style={[StyleSheet.absoluteFill, styles.backdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.springify().damping(20).stiffness(220)}
        exiting={SlideOutDown.duration(200)}
        style={[styles.panel, { backgroundColor: theme.surface, maxHeight: height * 0.86, paddingBottom: insets.bottom + Space.md }]}>
        <View style={styles.head}>
          <Text variant="title2" accessibilityRole="header" style={styles.flex}>
            {t('session.logTitle')}
          </Text>
          <IconButton icon={X} label={t('common.close')} onPress={onClose} testID="log-close" />
        </View>
        {needsConfirm ? (
          <View style={styles.confirm}>
            <Text color="textMuted">{t('session.passengerHint')}</Text>
            <OptionCard
              testID="passenger-confirm"
              icon={UserRoundCheck}
              title={t('session.passengerConfirm')}
              selected={confirming}
              onPress={() => setConfirming(!confirming)}
            />
            <Button testID="passenger-continue" size="tutor" label={t('common.continue')} disabled={!confirming} onPress={confirmPassenger} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {ERROR_CATEGORIES.map((category) => (
              <CategoryRow key={category} category={category} onLogged={onClose} />
            ))}
          </ScrollView>
        )}
      </Animated.View>
    </View>
  );
}

function CategoryRow({ category, onLogged }: { category: ErrorCategory; onLogged: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const sessionId = useDriveStore((s) => s.sessionId);
  const position = useDriveStore((s) => s.position);
  const addError = useDriveStore((s) => s.addError);

  const log = async (severity: Severity) => {
    if (!sessionId) return;
    if (severity === 'serious') haptics.error();
    else haptics.warning();
    const id = await sessionRepository.logError(sessionId, category, severity, position);
    addError({ id, category, severity });
    onLogged();
  };

  const label = t(`categories.${category}`);
  return (
    <View style={[styles.row, { backgroundColor: theme.surfaceRaised, borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View style={styles.buttons}>
        {(['minor', 'serious'] as const).map((severity) => (
          <PressableScale
            key={severity}
            testID={`log-${category}-${severity}`}
            onPress={() => void log(severity)}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${t(`session.${severity}`)}`}
            style={[styles.severity, { backgroundColor: severity === 'serious' ? theme.dangerSoft : theme.warningSoft }]}>
            <Text style={[styles.severityText, { color: severity === 'serious' ? theme.danger : theme.warning }]}>
              {t(`session.${severity}`)}
            </Text>
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    borderCurve: 'continuous',
    paddingTop: Space.xl,
  },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Gutter, paddingBottom: Space.md },
  confirm: { paddingHorizontal: Gutter, gap: Space.lg, paddingBottom: Space.md },
  list: { paddingHorizontal: Gutter, gap: Space.md, paddingBottom: Space.md },
  row: { borderRadius: Radius.card, borderWidth: 1, padding: Space.md, gap: Space.md },
  label: { fontFamily: Font.semiBold, fontSize: 18, lineHeight: 24, paddingHorizontal: Space.xs },
  buttons: { flexDirection: 'row', gap: Space.sm },
  severity: { flex: 1, height: TutorTouch, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
  severityText: { fontFamily: Font.semiBold, fontSize: 18, lineHeight: 24 },
});

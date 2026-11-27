import { router } from 'expo-router';
import { ClipboardCheck, Route } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Icon, ListDivider, PressableScale, Text } from '@/components/kit';
import { MinTouch, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration, formatKm, formatShortDate } from '@/lib/format';
import type { Session } from '@/models/session';

/** One finished session in a list: date, stage, distance and duration. */
export function SessionRow({ session, divider }: { session: Session; divider?: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const mock = session.kind === 'mock';
  const title = mock ? t('exam.mockTitle') : `${t('session.stage')} ${session.stage}`;
  const meta = `${formatKm(session.distanceM / 1000)} ${t('common.km')} · ${formatDuration(session.durationS)}`;
  return (
    <>
      {divider ? <ListDivider inset={68} /> : null}
      <PressableScale
        scaleTo={0.99}
        onPress={() => router.push({ pathname: '/session/summary/[id]', params: { id: session.id, review: '1' } })}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${formatShortDate(session.startedAt)}, ${meta}`}
        style={styles.row}>
        <View style={[styles.icon, { backgroundColor: mock ? theme.infoSoft : theme.accentSoft }]}>
          <Icon icon={mock ? ClipboardCheck : Route} size={18} color={mock ? 'info' : 'accentText'} />
        </View>
        <View style={styles.texts}>
          <Text variant="bodyStrong">{title}</Text>
          <Text variant="caption" color="textMuted">
            {formatShortDate(session.startedAt)}
          </Text>
        </View>
        <Text variant="calloutStrong" color="textMuted">
          {meta}
        </Text>
      </PressableScale>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, minHeight: MinTouch + 16, paddingHorizontal: Space.lg, paddingVertical: Space.md },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 1 },
});

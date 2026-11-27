import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Text } from '@/components/kit';
import { Space } from '@/constants/theme';
import { useLearner, useRefreshAll } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';
import { hasSession, syncAll } from '@/repositories/sync-repository';

/**
 * Onboarding until the learner exists on this device; the tabs after. Signed in on a phone with
 * no local data (a reinstall, a new phone, a magic link just opened): bring the account's data
 * down first, so the learner never onboards over their own account.
 */
export default function Gate() {
  const { t } = useTranslation();
  const theme = useTheme();
  const refreshAll = useRefreshAll();
  const { data: learner, isPending } = useLearner();
  const [restoring, setRestoring] = useState<'checking' | 'pulling' | 'done'>('checking');

  useEffect(() => {
    if (isPending || learner) return;
    let alive = true;
    void (async () => {
      try {
        if (await hasSession()) {
          if (alive) setRestoring('pulling');
          await syncAll();
          await refreshAll();
        }
      } catch {
        // Offline or the server failed: onboarding still works, and the next sync reconciles.
      } finally {
        if (alive) setRestoring('done');
      }
    })();
    return () => {
      alive = false;
    };
  }, [isPending, learner, refreshAll]);

  if (learner) return <Redirect href="/(tabs)" />;
  if (isPending || restoring !== 'done') {
    return (
      <View style={[styles.fill, { backgroundColor: theme.bg }]} testID="gate">
        {restoring === 'pulling' ? (
          <View style={styles.center} testID="gate-restoring">
            <ActivityIndicator color={theme.accent} />
            <Text color="textMuted" align="center">
              {t('sync.restoring')}
            </Text>
          </View>
        ) : null}
      </View>
    );
  }
  return <Redirect href="/welcome" />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Space.md },
});

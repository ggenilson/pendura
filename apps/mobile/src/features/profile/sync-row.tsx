import { AlertCircle, CloudCheck, CloudOff, RefreshCw } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';

import { ListRow } from '@/components/kit';
import { useRefreshAll } from '@/hooks/use-data';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { formatShortDate } from '@/lib/format';
import { useSyncStatus, type SyncStatus } from '@/lib/sync-status';
import { syncAll } from '@/repositories/sync-repository';

type T = ReturnType<typeof useTranslation>['t'];

/** "Synced 3 min ago", "Syncing…", "Offline · …": what the last sync really did. */
export function describeSync({ phase, lastSyncedAt }: SyncStatus, t: T, now = Date.now()): string {
  if (phase === 'syncing') return t('profile.syncState.syncing');
  if (phase === 'offline') return t('profile.syncState.offline');
  if (phase === 'error') return t('profile.syncState.error');
  if (!lastSyncedAt) return t('profile.syncState.never');
  const minutes = Math.floor((now - new Date(lastSyncedAt).getTime()) / 60_000);
  if (minutes < 1) return t('profile.syncState.justNow');
  if (minutes < 60) return t('profile.syncState.minutes', { count: minutes });
  if (minutes < 24 * 60) return t('profile.syncState.hours', { count: Math.floor(minutes / 60) });
  return t('profile.syncState.on', { date: formatShortDate(lastSyncedAt) });
}

/** Profile > Account: the account's email, the real sync state, tap to sync now. */
export function SyncRow({ email }: { email: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const status = useSyncStatus();
  const refreshAll = useRefreshAll();
  const [, tick] = useState(0);

  // Keeps "3 min ago" honest while the screen stays open.
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  const syncNow = () => {
    if (status.phase === 'syncing') return;
    void syncAll()
      .then((r) => (r === 'synced' ? refreshAll() : undefined))
      .catch(() => haptics.error());
  };

  const icon = status.phase === 'offline' ? CloudOff : status.phase === 'error' ? AlertCircle : status.phase === 'syncing' ? RefreshCw : CloudCheck;
  return (
    <ListRow
      testID="profile-account"
      icon={icon}
      iconColor={status.phase === 'error' ? 'danger' : status.phase === 'synced' || status.phase === 'idle' ? 'accentText' : undefined}
      title={email}
      subtitle={describeSync(status, t)}
      onPress={syncNow}
      trailing={status.phase === 'syncing' ? <ActivityIndicator color={theme.textMuted} testID="profile-syncing" /> : undefined}
    />
  );
}

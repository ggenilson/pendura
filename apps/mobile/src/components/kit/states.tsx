import { WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Button } from './button';
import { Icon, type IconComponent } from './icon';
import { Skeleton } from './skeleton';
import { Text } from './text';

/** A screen-shaped skeleton: a title and a few cards. */
export function LoadingState() {
  return (
    <View style={styles.loading} accessibilityLabel="A carregar" accessible>
      <Skeleton width="45%" height={14} />
      <Skeleton width="70%" height={34} />
      <Skeleton height={180} radius={Radius.card} style={styles.gapTop} />
      <Skeleton height={96} radius={Radius.card} />
      <Skeleton height={96} radius={Radius.card} />
    </View>
  );
}

/** Never a dead end: says what this place is for and offers the next step. */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: IconComponent;
  title: string;
  body?: string;
  action?: { label: string; onPress: () => void };
}) {
  const theme = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.iconWell, { backgroundColor: theme.surfaceRaised, borderColor: theme.border }]}>
        <Icon icon={icon} size={26} color="textMuted" />
      </View>
      <View style={styles.texts}>
        <Text variant="title3" align="center">
          {title}
        </Text>
        {body ? (
          <Text variant="callout" color="textMuted" align="center">
            {body}
          </Text>
        ) : null}
      </View>
      {action ? <Button label={action.label} onPress={action.onPress} variant="secondary" size="medium" /> : null}
    </View>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={WifiOff}
      title={t('common.loadErrorTitle')}
      body={t('common.loadErrorBody')}
      action={{ label: t('common.retry'), onPress: onRetry }}
    />
  );
}

const styles = StyleSheet.create({
  loading: { gap: Space.md, paddingTop: Space.lg },
  gapTop: { marginTop: Space.md },
  empty: { alignItems: 'center', gap: Space.lg, paddingVertical: Space.huge, paddingHorizontal: Space.xl },
  iconWell: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { gap: Space.xs, alignItems: 'center', maxWidth: 300 },
});

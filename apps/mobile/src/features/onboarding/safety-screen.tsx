import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ArrowLeft, Ban, Hand, ShieldCheck, Smartphone } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button, Card, Glow, Icon, IconButton, OptionCard, Screen, Text } from '@/components/kit';
import { Space } from '@/constants/theme';
import { useOnboardingStore } from '@/features/onboarding/onboarding-store';
import { useRefreshAll } from '@/hooks/use-data';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/error-messages';
import { learnerRepository } from '@/repositories/learner-repository';
import { syncAll } from '@/repositories/sync-repository';

const ICONS = [Smartphone, Hand, Ban];

/** Mandatory safety notice with a checkbox (§4.1.5). Accepting it saves the learner. */
export default function SafetyScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [accepted, setAccepted] = useState(false);
  const answers = useOnboardingStore((s) => s.answers);
  const reset = useOnboardingStore((s) => s.reset);
  const refreshAll = useRefreshAll();
  const items = t('safety.items', { returnObjects: true }) as string[];

  const create = useMutation({
    mutationFn: async () => {
      const data = answers();
      if (!data) throw new Error('Incomplete onboarding');
      return learnerRepository.create(data);
    },
    onSuccess: async () => {
      haptics.success();
      reset();
      await refreshAll();
      // Signed in already (magic link before onboarding): the new learner goes up straight away.
      void syncAll().catch(() => undefined);
      router.replace('/(tabs)');
      router.push('/invite');
    },
  });

  return (
    <Screen scroll={false} testID="safety">
      <IconButton icon={ArrowLeft} label={t('common.back')} onPress={() => router.back()} />
      <View style={styles.body}>
        <Animated.View entering={FadeInDown.duration(400)} style={styles.head}>
          <View style={[styles.badge, { backgroundColor: theme.successSoft }]}>
            <Icon icon={ShieldCheck} size={28} color="success" />
          </View>
          <Text variant="eyebrow" color="success">
            {t('safety.eyebrow')}
          </Text>
          <Text variant="title1" accessibilityRole="header">
            {t('safety.title')}
          </Text>
          <Text color="textMuted">{t('safety.body')}</Text>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(120).duration(400)}>
          <Card padded={false}>
            <Glow color={theme.success} opacity={0.05} />
            {items.map((line, index) => (
              <View key={line} style={[styles.item, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }]}>
                <Icon icon={ICONS[index] ?? ShieldCheck} size={20} color="textMuted" />
                <Text variant="callout" style={styles.flex}>
                  {line}
                </Text>
              </View>
            ))}
          </Card>
        </Animated.View>
      </View>
      <View style={styles.footer}>
        <OptionCard testID="safety-check" title={t('safety.check')} selected={accepted} onPress={() => setAccepted(!accepted)} />
        {create.error ? (
          <Text variant="callout" color="danger">
            {errorMessage(create.error, t)}
          </Text>
        ) : null}
        <Button
          testID="safety-accept"
          label={t('safety.cta')}
          disabled={!accepted}
          loading={create.isPending}
          onPress={() => create.mutate()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { flex: 1, justifyContent: 'center', gap: Space.xxl },
  head: { gap: Space.md },
  badge: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: Space.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: Space.lg, padding: Space.xl },
  footer: { gap: Space.md },
});

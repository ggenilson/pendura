import { minExamDate } from '@pendura/shared';
import { useMutation } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import {
  ClipboardCheck,
  LogOut,
  Mail,
  Route,
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  Car,
  FileDown,
  LayoutGrid,
  MapPin,
  Languages,
  Moon,
  Trash2,
  User,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';

import { Card, Chip, ListDivider, ListRow, Screen, Section, Text } from '@/components/kit';
import { Font, Space } from '@/constants/theme';
import pack from '@/content/theory/pack.json';
import { usePreferences } from '@/features/preferences/preferences';
import { useLearner, useRefreshAll } from '@/hooks/use-data';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';
import { cloudTrailsEnabled, setCloudTrails } from '@/lib/cloud-trails';
import { BACKEND_ENABLED } from '@/lib/config';
import { wipeDatabase } from '@/lib/db';
import { signOutAndClear } from '@/lib/sign-out';
import { syncStatus } from '@/lib/sync-status';
import { SyncRow } from '@/features/profile/sync-row';
import { authRepository } from '@/repositories/auth-repository';
import { firstNameOf, formatDate } from '@/lib/format';
import { examCenterRepository } from '@/repositories/exam-center-repository';

/** Profile and settings (§4.9). */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { data: learner } = useLearner();
  const { theme: themePreference, language } = usePreferences();
  const refreshAll = useRefreshAll();

  const [email, setEmail] = useState<string | null>(null);
  const [trails, setTrails] = useState(cloudTrailsEnabled);
  const toggleTrails = (next: boolean) => {
    haptics.select();
    if (!next) {
      setTrails(false);
      void setCloudTrails(false);
      return;
    }
    Alert.alert(t('profile.cloudTrailsTitle'), t('profile.cloudTrailsBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.cloudTrailsConfirm'),
        onPress: () => {
          setTrails(true);
          void setCloudTrails(true);
        },
      },
    ]);
  };
  useEffect(() => {
    void authRepository.currentEmail().then(setEmail);
  }, []);

  const remove = useMutation({
    mutationFn: async () => {
      await authRepository.deleteAccount();
      await wipeDatabase();
      syncStatus.reset();
    },
    onSuccess: async () => {
      haptics.success();
      await refreshAll();
      router.dismissAll();
      router.replace('/welcome');
    },
  });

  if (!learner) return <Screen topInset={false}>{null}</Screen>;
  const center = examCenterRepository.byId(learner.examCenterId);
  const initials = learner.name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const leave = async (force = false) => {
    try {
      await signOutAndClear({ force });
    } catch {
      // Could not upload what is left: say so before anything is lost.
      Alert.alert(t('profile.signOutOfflineTitle'), t('profile.signOutOfflineBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('profile.signOutAnyway'), style: 'destructive', onPress: () => void leave(true) },
      ]);
      return;
    }
    haptics.success();
    setEmail(null);
    await refreshAll();
    router.dismissAll();
    router.replace('/welcome');
  };
  const confirmSignOut = () =>
    Alert.alert(t('profile.signOutTitle'), t('profile.signOutBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.signOutConfirm'), style: 'destructive', onPress: () => void leave() },
    ]);

  const confirmDelete = () =>
    Alert.alert(t('profile.deleteTitle'), t('profile.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.deleteConfirm'), style: 'destructive', onPress: () => remove.mutate() },
    ]);

  const edit = (field: 'name' | 'tutorName' | 'schoolName') =>
    router.push({ pathname: '/profile/edit/[field]', params: { field } });

  return (
    <Screen topInset={false} testID="profile">
      <View style={styles.head}>
        <View style={[styles.avatar, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}>
          <Text style={[styles.initials, { color: theme.accentText }]}>{initials}</Text>
        </View>
        <View style={styles.flex}>
          <Text variant="title2">{learner.name}</Text>
          <View style={styles.chips}>
            <Chip label={learner.gearbox === 'manual' ? t('onboarding.gearbox.manual') : t('onboarding.gearbox.automatic')} />
            <Chip tone="accent" label={learner.plan === 'complete' ? t('plan.premium') : t('plan.free')} />
          </View>
        </View>
      </View>

      <Section title={t('profile.learner')}>
        <Card padded={false}>
          <ListRow icon={User} title={t('profile.name')} value={firstNameOf(learner.name)} onPress={() => edit('name')} />
          <ListDivider />
          <ListRow
            icon={Users}
            title={t('profile.tutor')}
            value={learner.tutorName ?? t('profile.noTutor')}
            onPress={() => edit('tutorName')}
          />
          <ListDivider />
          <ListRow icon={UserPlus} iconColor="accentText" title={t('profile.inviteTutor')} onPress={() => router.push('/invite')} />
          <ListDivider />
          <ListRow
            icon={Building2}
            title={t('profile.school')}
            value={learner.schoolName ?? t('profile.notSet')}
            onPress={() => edit('schoolName')}
          />
          <ListDivider />
          <ListRow
            testID="profile-exam-center"
            icon={MapPin}
            title={t('profile.examCenter')}
            value={center?.name ?? t('profile.notSet')}
            onPress={() => router.push('/profile/exam-center')}
          />
          <ListDivider />
          <ListRow
            icon={Car}
            title={t('profile.gearbox')}
            value={learner.gearbox === 'manual' ? t('onboarding.gearbox.manual') : t('onboarding.gearbox.automatic')}
          />
        </Card>
      </Section>

      <Section title={t('profile.practice')}>
        <Card padded={false}>
          <ListRow
            testID="profile-imt"
            icon={CalendarDays}
            title={t('profile.imtDate')}
            value={learner.imtNotifiedAt ? formatDate(learner.imtNotifiedAt) : t('profile.notSet')}
            onPress={() => router.push('/profile/imt-date')}
          />
          <ListDivider />
          <ListRow
            icon={CalendarCheck}
            title={t('profile.minExamDate')}
            value={learner.imtNotifiedAt ? formatDate(minExamDate(learner.imtNotifiedAt)) : '—'}
          />
          <ListDivider />
          <ListRow icon={Users} title={t('tutor.modeTitle')} subtitle={t('tutor.modeBody')} onPress={() => router.push('/tutor')} />
        </Card>
      </Section>

      {BACKEND_ENABLED ? (
        <Section title={t('profile.account')}>
          <Card padded={false}>
            {email ? (
              <>
                <SyncRow email={email} />
                <ListDivider />
                <ListRow
                  icon={Route}
                  title={t('profile.cloudTrails')}
                  subtitle={t('profile.cloudTrailsHint')}
                  trailing={
                    <Switch
                      testID="profile-cloud-trails"
                      value={trails}
                      onValueChange={toggleTrails}
                      trackColor={{ true: theme.accent, false: theme.surfaceRaised }}
                      accessibilityLabel={t('profile.cloudTrails')}
                    />
                  }
                />
                <ListDivider />
                <ListRow
                  testID="profile-sign-out"
                  icon={LogOut}
                  title={t('profile.signOut')}
                  onPress={confirmSignOut}
                />
              </>
            ) : (
              <ListRow testID="profile-sign-in" icon={Mail} title={t('profile.signIn')} value={t('profile.signInHint')} onPress={() => router.push('/sign-in')} />
            )}
          </Card>
        </Section>
      ) : null}

      <Section title={t('profile.app')}>
        <Card padded={false}>
          <ListRow
            testID="profile-theme"
            icon={Moon}
            title={t('profile.theme')}
            value={t(`profile.themes.${themePreference}`)}
            onPress={() => router.push('/profile/theme')}
          />
          <ListDivider />
          <ListRow
            testID="profile-language"
            icon={Languages}
            title={t('profile.language')}
            value={t(`profile.languages.${language}`)}
            onPress={() => router.push('/profile/language')}
          />
          <ListDivider />
          <ListRow icon={Bell} title={t('profile.notifications')} value={t('common.soon')} />
          <ListDivider />
          <ListRow icon={FileDown} title={t('profile.export')} value={t('common.soon')} />
          {pack.dev ? (
            <>
              <ListDivider />
              <ListRow testID="profile-review" icon={ClipboardCheck} title={t('theory.review.title')} onPress={() => router.push('/theory/review')} />
            </>
          ) : null}
          {__DEV__ ? (
            <>
              <ListDivider />
              <ListRow icon={LayoutGrid} title={t('profile.catalogue')} onPress={() => router.push('/catalogue')} />
            </>
          ) : null}
        </Card>
      </Section>

      <Card padded={false}>
        <ListRow icon={Trash2} title={t('profile.deleteAccount')} destructive onPress={confirmDelete} />
      </Card>

      <View style={styles.footer}>
        <Text variant="caption" color="textFaint" align="center">
          {t('common.disclaimer')}
        </Text>
        <Text variant="caption" color="textFaint" align="center">
          {t('profile.version', { version: Constants.expoConfig?.version ?? '0.1.0' })}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.lg },
  avatar: { width: 64, height: 64, borderRadius: 32, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: Font.display, fontSize: 24, lineHeight: 30 },
  chips: { flexDirection: 'row', gap: Space.sm, marginTop: Space.xs },
  footer: { gap: Space.xs },
});

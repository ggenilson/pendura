import { router } from 'expo-router';
import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Icon, IconButton, Text, TextField } from '@/components/kit';
import { Gutter, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { BACKEND_ENABLED } from '@/lib/config';
import { errorMessage } from '@/lib/error-messages';
import { authRepository } from '@/repositories/auth-repository';

/**
 * Magic link, Apple and Google (§4.1, Supabase Auth). Until the Supabase project is configured
 * the app runs local-only and this screen says so.
 */
export default function SignInScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await authRepository.sendMagicLink(email);
      setSentTo(email.trim());
    } catch (e) {
      setError(errorMessage(e, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + Space.sm, paddingBottom: insets.bottom + Space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <IconButton icon={ArrowLeft} label={t('common.back')} onPress={() => router.back()} />
      <View style={styles.head}>
        <Text variant="title1" accessibilityRole="header">
          {t('signIn.title')}
        </Text>
        <Text color="textMuted">{t('signIn.body')}</Text>
      </View>

      {!BACKEND_ENABLED ? (
        <Card glow>
          <View style={styles.localRow}>
            <Icon icon={ShieldCheck} color="accentText" />
            <Text variant="bodyStrong">{t('signIn.localOnlyTitle')}</Text>
          </View>
          <Text variant="callout" color="textMuted" style={styles.localBody}>
            {t('signIn.localOnlyBody')}
          </Text>
          <Button label={t('signIn.continueLocal')} onPress={() => router.replace('/questions')} />
        </Card>
      ) : sentTo ? (
        <Card glow testID="sign-in-sent">
          <View style={styles.localRow}>
            <Icon icon={Mail} color="accentText" />
            <Text variant="bodyStrong">{t('signIn.sentTitle')}</Text>
          </View>
          <Text variant="callout" color="textMuted" style={styles.localBody}>
            {t('signIn.sentBody', { email: sentTo })}
          </Text>
        </Card>
      ) : (
        <View style={styles.form}>
          <TextField
            testID="sign-in-email"
            label={t('signIn.emailLabel')}
            placeholder={t('signIn.emailPlaceholder')}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={() => void send()}
          />
          {error ? (
            <Text variant="callout" color="danger">
              {error}
            </Text>
          ) : null}
          <Button testID="sign-in-send" label={t('signIn.send')} icon={Mail} loading={busy} disabled={!email.includes('@')} onPress={() => void send()} />
        </View>
      )}
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: Gutter, gap: Space.xxl },
  head: { gap: Space.sm },
  form: { gap: Space.lg },
  localRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  localBody: { marginTop: Space.sm, marginBottom: Space.xl },
});

import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Copy, Share2, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Share, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';

import { Button, Card, Glow, IconButton, Screen, Text } from '@/components/kit';
import { Font, Radius, Space } from '@/constants/theme';
import { useLearner } from '@/hooks/use-data';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';

/**
 * Invite the tutor (§4.1.4): a short code to share. Linking it to a tutor account needs the
 * backend; until then the code is what the tutor will type when the tutor web app ships.
 */
export default function InviteScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { data: learner } = useLearner();
  const [copied, setCopied] = useState(false);
  const code = learner?.inviteCode ?? '------';

  const share = () =>
    void Share.share({ message: t('invite.shareMessage', { code }) }).catch(() => undefined);

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    haptics.success();
    setCopied(true);
  };

  return (
    <Screen scroll={false} testID="invite">
      <View style={styles.top}>
        <IconButton icon={X} label={t('common.close')} onPress={() => router.back()} testID="invite-close" />
      </View>
      <View style={styles.body}>
        <Animated.View entering={FadeInDown.duration(400)} style={styles.head}>
          <Text variant="title1" align="center" accessibilityRole="header">
            {t('invite.title')}
          </Text>
          <Text color="textMuted" align="center">
            {t('invite.body')}
          </Text>
        </Animated.View>
        <Animated.View entering={ZoomIn.delay(150).springify().damping(16)}>
          <Card glow style={styles.codeCard}>
            <Glow cx="50%" cy="50%" r="70%" opacity={0.1} />
            <Text variant="eyebrow" color="textMuted" align="center">
              {t('invite.codeLabel')}
            </Text>
            <View style={styles.codeRow} accessible accessibilityLabel={`${t('invite.codeLabel')}: ${code.split('').join(' ')}`}>
              {code.split('').map((char, index) => (
                <View key={index} style={[styles.codeCell, { backgroundColor: theme.surfaceRaised, borderColor: theme.border }]}>
                  <Text style={[styles.codeChar, { color: theme.text }]}>{char}</Text>
                </View>
              ))}
            </View>
            {copied ? (
              <Animated.View entering={FadeIn}>
                <Text variant="captionStrong" color="success" align="center">
                  {t('invite.copied')}
                </Text>
              </Animated.View>
            ) : null}
          </Card>
        </Animated.View>
        <Text variant="caption" color="textFaint" align="center">
          {t('invite.tutorWebSoon')}
        </Text>
      </View>
      <View style={styles.actions}>
        <Button testID="invite-share" label={t('invite.share')} icon={Share2} onPress={share} />
        <Button label={t('invite.copy')} icon={Copy} variant="secondary" onPress={() => void copy()} />
        <Button testID="invite-later" label={t('invite.later')} variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'flex-end' },
  body: { flex: 1, justifyContent: 'center', gap: Space.xxl },
  head: { gap: Space.sm },
  codeCard: { gap: Space.lg, paddingVertical: Space.xxl },
  codeRow: { flexDirection: 'row', justifyContent: 'center', gap: Space.sm },
  codeCell: {
    width: 44,
    height: 56,
    borderRadius: Radius.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeChar: { fontFamily: Font.display, fontSize: 26, lineHeight: 32, letterSpacing: 0 },
  actions: { gap: Space.sm },
});

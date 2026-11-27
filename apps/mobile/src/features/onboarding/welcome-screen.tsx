import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button, Glow, Screen, Text } from '@/components/kit';
import { Space } from '@/constants/theme';
import { LanguageToggle } from '@/features/onboarding/language-toggle';
import { RoundaboutHero } from '@/features/onboarding/roundabout-hero';
import { useTheme } from '@/hooks/use-theme';

/** First impression (§6.8): the roundabout animation, one promise, one button. */
export default function WelcomeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const heroSize = Math.min(width, height * 0.48 * (320 / 300));

  return (
    <Screen scroll={false} testID="welcome">
      <Glow cx="50%" cy="30%" r="70%" opacity={0.06} />
      <View style={styles.top}>
        <LanguageToggle />
      </View>
      <View style={styles.hero}>
        <RoundaboutHero size={heroSize} />
        {/* The roads fade into the night at the edges. */}
        <LinearGradient
          pointerEvents="none"
          colors={[theme.bg, 'transparent', 'transparent', theme.bg]}
          locations={[0, 0.22, 0.78, 1]}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          pointerEvents="none"
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          colors={[theme.bg, 'transparent', 'transparent', theme.bg]}
          locations={[0, 0.12, 0.88, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <View style={styles.copy}>
        <Animated.View entering={FadeInDown.delay(250).duration(500)} style={styles.texts}>
          <View style={styles.brandRow}>
            <Text variant="eyebrow" color="accentText">
              Pendura
            </Text>
            <Text variant="eyebrow" color="textFaint">
              ·
            </Text>
            <Text variant="eyebrow" color="textMuted">
              {t('welcome.eyebrow')}
            </Text>
          </View>
          <Text variant="title1" accessibilityRole="header">
            {t('welcome.title')}
          </Text>
          <Text variant="body" color="textMuted">
            {t('welcome.body')}
          </Text>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(400).duration(500)} style={styles.actions}>
          <Button
            testID="welcome-start"
            label={t('welcome.start')}
            trailingIcon={ArrowRight}
            onPress={() => router.push('/questions')}
          />
          <Button label={t('welcome.haveAccount')} variant="ghost" onPress={() => router.push('/sign-in')} />
          <Text variant="caption" color="textFaint" align="center">
            {t('common.disclaimer')}
          </Text>
        </Animated.View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { zIndex: 1 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', marginHorizontal: -20 },
  copy: { gap: Space.xxl },
  texts: { gap: Space.md },
  brandRow: { flexDirection: 'row', gap: Space.sm, alignItems: 'center' },
  actions: { gap: Space.sm },
});

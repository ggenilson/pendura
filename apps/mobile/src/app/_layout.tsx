import '@/i18n';
import '@/lib/location';

import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { Colors, Font } from '@/constants/theme';
import { QUERY_RETRIES, QUERY_STALE_MS } from '@/constants/query-timings';
import { AuthBridge } from '@/features/auth/auth-bridge';
import { PreferencesProvider } from '@/features/preferences/preferences';
import { useScheme } from '@/hooks/use-theme';

void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 400, fade: true });

function navigationTheme(scheme: 'light' | 'dark') {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const c = Colors[scheme];
  return {
    ...base,
    colors: { ...base.colors, primary: c.accent, background: c.bg, card: c.bg, text: c.text, border: c.border, notification: c.danger },
  };
}

// Sheets: native form sheets with a grabber (the BottomSheet of §14 phase 0).
const sheet = (detents: number[]) => ({
  presentation: 'formSheet' as const,
  sheetAllowedDetents: detents,
  sheetGrabberVisible: true,
  sheetCornerRadius: 24,
  headerShown: false,
});

function RootStack() {
  const { t } = useTranslation();
  const scheme = useScheme();
  const c = Colors[scheme];
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
          headerTintColor: c.text,
          headerStyle: { backgroundColor: c.bg },
          headerTitleStyle: { fontFamily: Font.semiBold, color: c.text },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(onboarding)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="plan/[stageId]" options={{ headerShown: true, title: '', headerTransparent: true }} />
        <Stack.Screen name="session/prepare" options={{ presentation: 'modal' }} />
        <Stack.Screen name="session/drive" options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="session/summary/[id]" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="exam/run" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="exam/result/[id]" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="exam/history" options={{ headerShown: true, title: t('exam.history') }} />
        <Stack.Screen name="map/point/[id]" options={sheet([0.5, 0.8])} />
        <Stack.Screen name="profile/index" options={{ headerShown: true, title: t('profile.title') }} />
        <Stack.Screen name="theory/quiz" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="theory/result/[id]" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="theory/topics" options={{ headerShown: true, title: t('theory.topicsTitle') }} />
        <Stack.Screen name="theory/tests" options={{ headerShown: true, title: t('theory.testsTitle') }} />
        <Stack.Screen name="theory/achievements" options={{ headerShown: true, title: t('theory.achievementsTitle') }} />
        <Stack.Screen name="theory/review" options={{ headerShown: true, title: t('theory.review.title') }} />
        <Stack.Screen name="theory/goal" options={sheet([0.62])} />
        <Stack.Screen name="profile/theme" options={sheet([0.42])} />
        <Stack.Screen name="profile/language" options={sheet([0.42])} />
        <Stack.Screen name="profile/edit/[field]" options={sheet([0.45, 0.9])} />
        <Stack.Screen name="profile/imt-date" options={sheet([0.62, 0.9])} />
        <Stack.Screen name="profile/exam-center" options={sheet([0.5, 0.9])} />
        <Stack.Screen name="auth/callback" options={{ animation: 'fade' }} />
        <Stack.Screen name="invite" options={{ presentation: 'modal' }} />
        <Stack.Screen name="catalogue" options={{ headerShown: true, title: t('catalogue.title') }} />
        <Stack.Screen name="tutor" options={{ presentation: 'fullScreenModal' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const scheme = useScheme();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
  });
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: QUERY_STALE_MS, retry: QUERY_RETRIES } } }),
  );
  const ready = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: Colors[scheme].bg }]}>
      <KeyboardProvider>
        <QueryClientProvider client={queryClient}>
          <PreferencesProvider>
            <AuthBridge />
            <ThemeProvider value={navigationTheme(scheme)}>
              <RootStack />
            </ThemeProvider>
          </PreferencesProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

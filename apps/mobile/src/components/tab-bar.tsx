import { BlurView } from 'expo-blur';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { ClipboardCheck, GraduationCap, House, Map, Milestone, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, PressableScale, Text } from '@/components/kit';
import { Gutter, Space } from '@/constants/theme';
import { haptics } from '@/hooks/use-haptics';
import { useScheme, useTheme } from '@/hooks/use-theme';

const ICONS: Record<string, LucideIcon> = {
  index: House,
  plan: Milestone,
  map: Map,
  theory: GraduationCap,
  exam: ClipboardCheck,
};

const LABELS = { index: 'tabs.home', plan: 'tabs.plan', theory: 'tabs.theory', map: 'tabs.map', exam: 'tabs.exam' } as const;

const layout = LinearTransition.springify().damping(20).stiffness(220);

/**
 * A floating, blurred capsule. The active tab opens into an amber-tinted pill with its label;
 * the others stay as icons (each still labelled for screen readers).
 */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const scheme = useScheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, Space.md) }]} pointerEvents="box-none">
      <View style={[styles.bar, { borderColor: theme.border }]}>
        <BlurView
          intensity={Platform.OS === 'ios' ? 50 : 0}
          tint={scheme === 'dark' ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: scheme === 'dark' ? 'rgba(20, 26, 33, 0.78)' : 'rgba(255, 255, 255, 0.82)' },
          ]}
        />
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const name = route.name as keyof typeof LABELS;
          const label = t(LABELS[name] ?? 'tabs.home');
          const glyph = ICONS[name] ?? House;
          return (
            <Animated.View key={route.key} layout={layout} style={focused ? styles.itemFocused : styles.item}>
              <PressableScale
                testID={`tab-${name}`}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: focused }}
                onPress={() => {
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!focused && !event.defaultPrevented) {
                    haptics.select();
                    navigateToTab(route.key);
                  }
                }}
                style={[styles.press, focused && { backgroundColor: theme.accentSoft }]}>
                <Icon icon={glyph} size={22} color={focused ? 'accentText' : 'textMuted'} strokeWidth={focused ? 2.2 : 2} />
                {focused ? (
                  <Animated.View entering={FadeIn.duration(220)}>
                    <Text variant="captionStrong" color="accentText" numberOfLines={1}>
                      {label}
                    </Text>
                  </Animated.View>
                ) : null}
              </PressableScale>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: Gutter, right: Gutter, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    height: 64,
    paddingHorizontal: Space.sm,
    borderRadius: 32,
    borderCurve: 'continuous',
    borderWidth: 1,
    overflow: 'hidden',
  },
  item: { flexGrow: 1, flexBasis: 0, alignItems: 'center' },
  itemFocused: { flexGrow: 2.2, flexBasis: 0, alignItems: 'center' },
  press: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm - 2,
    height: 48,
    minWidth: 48,
    paddingHorizontal: Space.md,
    borderRadius: 24,
  },
});

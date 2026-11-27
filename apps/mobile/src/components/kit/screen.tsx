import { LinearGradient } from 'expo-linear-gradient';
import { useScrollToTop } from 'expo-router';
import { useRef, type ComponentRef, type ReactElement, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type RefreshControlProps, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Gutter, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Room left under the floating tab bar. */
export const TAB_BAR_CLEARANCE = 112;

/**
 * Every screen's body: the theme background, 20 pt side margins, safe areas, and evenly spaced
 * sections. `scroll={false}` for screens that lay themselves out (Drive Mode, onboarding steps).
 */
export function Screen({
  children,
  scroll = true,
  tabBar = false,
  topInset = true,
  refreshControl,
  contentStyle,
  testID,
}: {
  children: ReactNode;
  scroll?: boolean;
  /** Leaves room for the floating tab bar. */
  tabBar?: boolean;
  /** Pads for the status bar; off under a native header. */
  topInset?: boolean;
  refreshControl?: ReactElement<RefreshControlProps>;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // Tapping the active tab again scrolls back to the top, as on iOS.
  useScrollToTop(scrollRef as unknown as Parameters<typeof useScrollToTop>[0]);
  const padding = {
    paddingTop: topInset ? insets.top + Space.sm : Space.lg,
    paddingBottom: tabBar ? TAB_BAR_CLEARANCE + insets.bottom : insets.bottom + Space.xxl,
  };
  if (!scroll) {
    return (
      <View testID={testID} style={[styles.fill, { backgroundColor: theme.bg }, styles.content, padding, contentStyle]}>
        {children}
      </View>
    );
  }
  return (
    <View style={[styles.fill, { backgroundColor: theme.bg }]}>
      <ScrollView
        ref={scrollRef}
        testID={testID}
        style={styles.fill}
        contentContainerStyle={[styles.content, styles.gap, padding, contentStyle]}
        contentInsetAdjustmentBehavior={topInset ? 'never' : 'automatic'}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}>
        {children}
      </ScrollView>
      {topInset ? (
        // Content scrolls under the status bar into the night instead of colliding with it.
        <LinearGradient
          pointerEvents="none"
          colors={[theme.bg, theme.bg, 'transparent']}
          locations={[0, 0.55, 1]}
          style={[styles.scrim, { height: insets.top + Space.xl }]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: Gutter },
  gap: { gap: Space.xxl },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0 },
});

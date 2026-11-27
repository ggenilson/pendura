import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/kit';
import { Gutter, Space } from '@/constants/theme';

/**
 * The content of a native form sheet: title, body, bottom padding. Scrolls when the content is
 * taller than the sheet (the exam-centre list), and taps reach the list while the keyboard is up.
 */
export function SheetLayout({ title, children }: { title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.sheet, { paddingBottom: insets.bottom + Space.lg }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}>
      <Text variant="title2" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheet: { paddingHorizontal: Gutter, paddingTop: Space.xxl, gap: Space.lg },
});

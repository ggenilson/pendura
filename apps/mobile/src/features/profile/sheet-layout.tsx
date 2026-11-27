import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/kit';
import { Gutter, Space } from '@/constants/theme';

/** The content of a native form sheet: title, body, bottom padding. */
export function SheetLayout({ title, children }: { title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + Space.lg }]}>
      <Text variant="title2" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ sheet: { paddingHorizontal: Gutter, paddingTop: Space.xxl, gap: Space.lg } });

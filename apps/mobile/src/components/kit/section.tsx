import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Space } from '@/constants/theme';

import { Text } from './text';

/** A titled group of content with an optional action on the right. */
export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: { label: string; onPress: () => void };
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text variant="title3" accessibilityRole="header">
          {title}
        </Text>
        {action ? (
          <Pressable onPress={action.onPress} hitSlop={12} accessibilityRole="button">
            <Text variant="calloutStrong" style={styles.action}>
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Space.md, marginTop: Space.sm },
  action: { textDecorationLine: 'underline' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Space.xxs },
});

import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Radius, Space } from '@/constants/theme';
import { haptics } from '@/hooks/use-haptics';
import { useTheme } from '@/hooks/use-theme';

import { Glow } from './glow';
import { PressableScale } from './pressable-scale';

export function Card({
  children,
  style,
  onPress,
  glow,
  raised,
  padded = true,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  /** The amber glow reserved for the screen's main card. */
  glow?: boolean;
  raised?: boolean;
  padded?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}) {
  const theme = useTheme();
  const cardStyle = [
    styles.card,
    {
      backgroundColor: raised ? theme.surfaceRaised : theme.surface,
      borderColor: glow ? theme.borderStrong : theme.border,
    },
    padded && styles.padded,
    style,
  ];
  const content = (
    <>
      {glow ? <Glow /> : null}
      {children}
    </>
  );
  if (!onPress) {
    return (
      <View style={cardStyle} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <PressableScale
      testID={testID}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      scaleTo={0.985}
      style={cardStyle}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    borderWidth: 1,
    overflow: 'hidden',
    // Near-invisible depth (§6.4).
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  padded: { padding: Space.xl },
});

import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { PressSpring } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A pressable that gives in to 0.97 under the finger (§6.5). */
export function PressableScale({
  children,
  style,
  scaleTo = 0.97,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
}) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  // get()/set() rather than .value, which the React Compiler treats as a mutation.
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(event) => {
        if (!reduceMotion) scale.set(withSpring(scaleTo, PressSpring));
        rest.onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withSpring(1, PressSpring));
        rest.onPressOut?.(event);
      }}
      style={[style, animated]}>
      {children}
    </AnimatedPressable>
  );
}

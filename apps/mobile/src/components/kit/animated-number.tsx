import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { Text, type TextProps } from './text';

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/** Counts up to `value` when it first shows or changes (§6.5). Static under Reduce Motion. */
export function AnimatedNumber({
  value,
  duration = 900,
  delay = 0,
  format = (n: number) => String(Math.round(n)),
  ...textProps
}: Omit<TextProps, 'children'> & {
  value: number;
  duration?: number;
  delay?: number;
  format?: (n: number) => string;
}) {
  const reduceMotion = useReducedMotion();
  const [animated, setShown] = useState(0);
  const from = useRef(0);
  const shown = reduceMotion ? value : animated;

  useEffect(() => {
    if (reduceMotion) return;
    const start = from.current;
    let frame = 0;
    let startedAt = 0;
    const timer = setTimeout(() => {
      const tick = (now: number) => {
        if (!startedAt) startedAt = now;
        const t = Math.min(1, (now - startedAt) / duration);
        const next = start + (value - start) * easeOutCubic(t);
        setShown(next);
        from.current = next;
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [value, duration, delay, reduceMotion]);

  return (
    <Text {...textProps} accessibilityLabel={textProps.accessibilityLabel ?? format(value)}>
      {format(shown)}
    </Text>
  );
}

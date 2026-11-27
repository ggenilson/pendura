import { StyleSheet, View } from 'react-native';

import { AnimatedNumber } from './animated-number';
import { Text } from './text';

/** A number with its unit and label: "42 km · Percorridos". */
export function Stat({
  value,
  unit,
  label,
  format,
  delay,
}: {
  value: number;
  unit?: string;
  label: string;
  format?: (n: number) => string;
  delay?: number;
}) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${format ? format(value) : Math.round(value)} ${unit ?? ''}`}>
      <View style={styles.valueRow}>
        <AnimatedNumber value={value} format={format} delay={delay} variant="number" />
        {unit ? (
          <Text variant="caption" color="textMuted" style={styles.unit}>
            {unit}
          </Text>
        ) : null}
      </View>
      <Text variant="caption" color="textMuted" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stat: { flex: 1, gap: 2 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  unit: { marginBottom: 2 },
});

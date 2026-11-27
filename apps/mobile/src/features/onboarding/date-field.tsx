import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { CalendarDays } from 'lucide-react-native';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';

import { Button, Card } from '@/components/kit';
import { Space } from '@/constants/theme';
import { useScheme, useTheme } from '@/hooks/use-theme';
import { currentLocale } from '@/i18n';
import { formatDate } from '@/lib/format';

const toIsoDate = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const fromIsoDate = (iso: string) => new Date(`${iso}T12:00:00`);

/** A calendar date: the native inline calendar on iOS, the system dialog on Android. */
export function DateField({
  value,
  onChange,
  minimumDate,
  maximumDate,
}: {
  value: string | null;
  onChange: (isoDate: string) => void;
  minimumDate?: Date;
  maximumDate?: Date;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const scheme = useScheme();
  // The native picker re-applies every prop change, so pass it stable dates (by calendar day):
  // a fresh `new Date()` on each render makes it reset and swallow the next tap.
  const minDay = minimumDate ? toIsoDate(minimumDate) : null;
  const maxDay = toIsoDate(maximumDate ?? new Date());
  const min = useMemo(() => (minDay ? fromIsoDate(minDay) : undefined), [minDay]);
  const max = useMemo(() => fromIsoDate(maxDay), [maxDay]);
  const current = useMemo(() => fromIsoDate(value ?? maxDay), [value, maxDay]);

  if (Platform.OS === 'android') {
    return (
      <Button
        variant="secondary"
        icon={CalendarDays}
        label={value ? formatDate(value) : t('onboarding.imt.pick')}
        onPress={() =>
          DateTimePickerAndroid.open({
            value: current,
            mode: 'date',
            minimumDate: min,
            maximumDate: max,
            onValueChange: (_event, date) => onChange(toIsoDate(date)),
          })
        }
      />
    );
  }

  return (
    <Card padded={false}>
      <View style={styles.inline}>
        <DateTimePicker
          value={current}
          mode="date"
          display="inline"
          locale={currentLocale()}
          themeVariant={scheme}
          accentColor={theme.accent}
          minimumDate={min}
          maximumDate={max}
          onValueChange={(_event, date) => onChange(toIsoDate(date))}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({ inline: { padding: Space.sm } });

import { localToday, minExamDate } from '@pendura/shared';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, Text } from '@/components/kit';
import { DateField } from '@/features/onboarding/date-field';
import { SheetLayout } from '@/features/profile/sheet-layout';
import { useLearner, useRefreshAll } from '@/hooks/use-data';
import { formatDate } from '@/lib/format';
import { learnerRepository } from '@/repositories/learner-repository';

const REGIME_START = new Date('2026-07-05T12:00:00');

/** Edit the IMT notification date; shows the resulting earliest exam date (§4.9). */
export default function ImtDateSheet() {
  const { t } = useTranslation();
  const { data: learner } = useLearner();
  const [date, setDate] = useState<string | null>(learner?.imtNotifiedAt ?? null);
  const refreshAll = useRefreshAll();
  const save = useMutation({
    mutationFn: () => learnerRepository.update({ imtNotifiedAt: date }),
    onSuccess: async () => {
      await refreshAll();
      router.back();
    },
  });
  const examDate = date ? minExamDate(date) : null;
  return (
    <SheetLayout title={t('profile.imtDate')}>
      <DateField value={date} minimumDate={REGIME_START} maximumDate={new Date()} onChange={setDate} />
      {examDate ? (
        <Text variant="bodyStrong" color="accentText">
          {examDate <= localToday() ? t('onboarding.imt.resultNow') : t('onboarding.imt.result', { date: formatDate(examDate) })}
        </Text>
      ) : null}
      <Button label={t('common.save')} disabled={!date} loading={save.isPending} onPress={() => save.mutate()} />
    </SheetLayout>
  );
}

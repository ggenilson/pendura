import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { CenterPicker } from '@/features/exam-centers/center-picker';
import { SheetLayout } from '@/features/profile/sheet-layout';
import { useLearner, useRefreshAll } from '@/hooks/use-data';
import { learnerRepository } from '@/repositories/learner-repository';

export default function ExamCenterSheet() {
  const { t } = useTranslation();
  const { data: learner } = useLearner();
  const refreshAll = useRefreshAll();
  const choose = useMutation({
    mutationFn: (id: string) => learnerRepository.update({ examCenterId: id }),
    onSuccess: async () => {
      await refreshAll();
      router.back();
    },
  });
  return (
    <SheetLayout title={t('onboarding.center.title')}>
      <CenterPicker selectedId={learner?.examCenterId ?? null} onSelect={(center) => choose.mutate(center.id)} />
    </SheetLayout>
  );
}

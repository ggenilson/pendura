import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { OptionCard } from '@/components/kit';
import { SheetLayout } from '@/features/profile/sheet-layout';
import { useLearner, useRefreshAll } from '@/hooks/use-data';
import { examCenterRepository } from '@/repositories/exam-center-repository';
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
      {examCenterRepository.list().map((center) => (
        <OptionCard
          key={center.id}
          icon={MapPin}
          title={center.name}
          body={center.placeholder ? `${center.district} · ${t('common.placeholderData')}` : center.district}
          selected={learner?.examCenterId === center.id}
          onPress={() => choose.mutate(center.id)}
        />
      ))}
    </SheetLayout>
  );
}

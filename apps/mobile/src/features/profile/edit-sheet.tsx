import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, TextField } from '@/components/kit';
import { SheetLayout } from '@/features/profile/sheet-layout';
import { useLearner, useRefreshAll } from '@/hooks/use-data';
import { learnerRepository } from '@/repositories/learner-repository';

type Field = 'name' | 'tutorName' | 'schoolName';

const TITLES = { name: 'profile.editName', tutorName: 'profile.editTutor', schoolName: 'profile.editSchool' } as const;

/** Edit one text field of the learner. */
export default function EditSheet() {
  const { t } = useTranslation();
  const { field: raw } = useLocalSearchParams<{ field: string }>();
  const field: Field = raw === 'tutorName' || raw === 'schoolName' ? raw : 'name';
  const { data: learner } = useLearner();
  const [value, setValue] = useState(learner?.[field] ?? '');
  const refreshAll = useRefreshAll();
  const save = useMutation({
    mutationFn: () =>
      learnerRepository.update(
        field === 'tutorName'
          ? { tutorName: value.trim() || null, hasTutor: Boolean(value.trim()) }
          : field === 'schoolName'
            ? { schoolName: value.trim() || null }
            : { name: value.trim() },
      ),
    onSuccess: async () => {
      await refreshAll();
      router.back();
    },
  });
  return (
    <SheetLayout title={t(TITLES[field])}>
      <TextField
        large
        autoFocus
        value={value}
        onChangeText={setValue}
        autoCapitalize="words"
        returnKeyType="done"
        onSubmitEditing={() => save.mutate()}
      />
      <Button label={t('common.save')} loading={save.isPending} disabled={field === 'name' && !value.trim()} onPress={() => save.mutate()} />
    </SheetLayout>
  );
}

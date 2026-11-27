import { DAILY_GOALS } from '@pendura/shared';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Target } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { OptionCard } from '@/components/kit';
import { SheetLayout } from '@/features/profile/sheet-layout';
import { useTheoryOverview } from '@/features/theory/use-theory';
import { useRefreshAll } from '@/hooks/use-data';
import { theoryRepository } from '@/repositories/theory-repository';

/** Pick the daily XP goal that drives the streak. */
export default function GoalSheet() {
  const { t } = useTranslation();
  const { data } = useTheoryOverview();
  const refreshAll = useRefreshAll();
  const set = useMutation({
    mutationFn: theoryRepository.setDailyGoal,
    onSuccess: async () => {
      await refreshAll();
      router.back();
    },
  });
  return (
    <SheetLayout title={t('theory.goal.title')}>
      {DAILY_GOALS.map((goal) => (
        <OptionCard
          key={goal}
          testID={`theory-goal-${goal}`}
          icon={Target}
          title={t(`theory.goal.levels.${goal}`)}
          body={t('theory.goal.perDay', { xp: goal })}
          selected={data?.profile.dailyGoal === goal}
          onPress={() => set.mutate(goal)}
        />
      ))}
    </SheetLayout>
  );
}

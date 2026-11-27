import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { useLearner } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';

/** Onboarding until the learner exists on this device; the tabs after. */
export default function Gate() {
  const theme = useTheme();
  const { data: learner, isPending } = useLearner();
  if (isPending) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
  return <Redirect href={learner ? '/(tabs)' : '/welcome'} />;
}

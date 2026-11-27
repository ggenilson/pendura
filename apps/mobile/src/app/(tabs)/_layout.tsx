import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/tab-bar';
import { useLearner } from '@/hooks/use-data';

/** Home · Plan · Código · Map · Exam (§4.2). Profile opens from the Home header. Only after onboarding. */
export default function TabsLayout() {
  const { data: learner, isPending } = useLearner();
  if (!isPending && !learner) return <Redirect href="/welcome" />;
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="plan" />
      <Tabs.Screen name="theory" />
      <Tabs.Screen name="map" />
      <Tabs.Screen name="exam" />
    </Tabs>
  );
}

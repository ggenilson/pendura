import { Card, LoadingState, Screen } from '@/components/kit';
import { TopicRow } from '@/features/theory/theory-screen';
import { useTheoryOverview } from '@/features/theory/use-theory';

/** Every topic with its mastery; tap to practise it. */
export default function TopicsScreen() {
  const { data } = useTheoryOverview();
  if (!data) return <LoadingState />;
  return (
    <Screen topInset={false} testID="theory-topics">
      <Card padded={false}>
        {data.topics.map((topic, index) => (
          <TopicRow key={topic.topic} topic={topic} divider={index > 0} />
        ))}
      </Card>
    </Screen>
  );
}

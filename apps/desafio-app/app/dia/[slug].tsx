import { useLocalSearchParams } from 'expo-router';
import { DevotionalScreen } from '../../src/screens';

export default function DevotionalRoute(): React.JSX.Element {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <DevotionalScreen slug={slug} />;
}

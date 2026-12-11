import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { DevotionalScreen } from '../../src/screens';

export default function DevotionalRoute(): React.JSX.Element {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [title, setTitle] = useState('');
  return (
    <>
      <Stack.Screen options={{ title }} />
      <DevotionalScreen onTitle={setTitle} slug={slug} />
    </>
  );
}

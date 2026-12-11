import { Tabs } from 'expo-router';
import { useMessages } from '../../src/hooks';
import { challengeColors } from '../../src/theme';

export default function TabsLayout(): React.JSX.Element {
  const { messages } = useMessages();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: challengeColors.ink,
        tabBarInactiveTintColor: challengeColors.bark,
        tabBarStyle: { backgroundColor: challengeColors.paper },
        tabBarLabelStyle: { fontSize: 14, fontWeight: '700' },
        // Text-only tabs: the labels are the whole navigation.
        tabBarIcon: () => null,
        tabBarIconStyle: { display: 'none' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: messages.tabHome }} />
      <Tabs.Screen
        name="mi-desafio"
        options={{ title: messages.tabMyChallenge }}
      />
    </Tabs>
  );
}

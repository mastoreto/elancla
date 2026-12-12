import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useMessages } from '../../src/hooks';
import { challengeColors } from '../../src/theme';

const TAB_ICON_SIZE = 24;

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
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: messages.tabHome,
          tabBarIcon: ({ focused }) => (
            <Ionicons
              color={focused ? challengeColors.ink : challengeColors.bark}
              name={focused ? 'home' : 'home-outline'}
              size={TAB_ICON_SIZE}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="mi-desafio"
        options={{
          title: messages.tabMyChallenge,
          tabBarIcon: ({ focused }) => (
            <Ionicons
              color={focused ? challengeColors.ink : challengeColors.bark}
              name={focused ? 'trophy' : 'trophy-outline'}
              size={TAB_ICON_SIZE}
            />
          ),
        }}
      />
    </Tabs>
  );
}

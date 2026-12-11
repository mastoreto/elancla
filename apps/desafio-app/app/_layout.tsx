import { Stack } from 'expo-router';
import { useEffect } from 'react';
import {
  ChallengeContentProvider,
  ParticipantProvider,
  RemindersProvider,
} from '../src/context';
import { useMessages } from '../src/hooks';
import { configureNotificationDisplay } from '../src/notifications';
import { challengeColors } from '../src/theme';

export default function RootLayout(): React.JSX.Element {
  const { messages } = useMessages();

  useEffect(() => {
    configureNotificationDisplay();
  }, []);

  return (
    <ChallengeContentProvider>
      <ParticipantProvider>
        <RemindersProvider>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: challengeColors.paper },
              headerTintColor: challengeColors.ink,
              headerShadowVisible: false,
              contentStyle: { backgroundColor: challengeColors.paper },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="dia/[slug]" options={{ title: '' }} />
            <Stack.Screen
              name="eliminar-cuenta"
              options={{ title: messages.deleteAccount.title }}
            />
          </Stack>
        </RemindersProvider>
      </ParticipantProvider>
    </ChallengeContentProvider>
  );
}

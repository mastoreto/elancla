import {
  Montserrat_400Regular,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  Montserrat_800ExtraBold,
} from '@expo-google-fonts/montserrat';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import {
  ChallengeContentProvider,
  ParticipantProvider,
  RemindersProvider,
} from '../src/context';
import { configureNotificationDisplay } from '../src/notifications';
import { challengeColors, FONT_FILES } from '../src/theme';

export default function RootLayout(): React.JSX.Element | null {
  const [fontsLoaded, fontError] = useFonts({
    ...FONT_FILES,
    Montserrat_400Regular,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
  });

  useEffect(() => {
    configureNotificationDisplay();
  }, []);

  // A face that fails to load falls back to the system one rather than blocking the app.
  if (!fontsLoaded && !fontError) return null;

  return (
    <ChallengeContentProvider>
      <ParticipantProvider>
        <RemindersProvider>
          {/* Every screen draws its own header, as in the design. */}
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: challengeColors.paper },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="dia/[slug]" />
            <Stack.Screen name="configuracion" />
            <Stack.Screen name="notificaciones" />
            <Stack.Screen
              name="cuenta"
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen name="eliminar-cuenta" />
            <Stack.Screen
              name="libros"
              options={{ animation: 'slide_from_bottom' }}
            />
          </Stack>
        </RemindersProvider>
      </ParticipantProvider>
    </ChallengeContentProvider>
  );
}

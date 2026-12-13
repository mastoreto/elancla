import { Tabs, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { TabBar } from '../../src/components/TabBar';
import { useParticipant } from '../../src/context';
import { useMessages } from '../../src/hooks';
import { loadPreference, savePreference } from '../../src/lib';

const isFlag = (value: unknown): value is boolean => typeof value === 'boolean';

export default function TabsLayout(): React.JSX.Element {
  const router = useRouter();
  const { messages } = useMessages();
  const { loaded, me } = useParticipant();
  const { nav } = messages;

  // On the first run, offer the account once: Google, an email code, or staying anonymous.
  useEffect(() => {
    if (!loaded || me?.registered) return;
    let cancelled = false;
    void loadPreference('account-offered', isFlag).then((offered) => {
      if (cancelled || offered) return;
      void savePreference('account-offered', true).catch(() => undefined);
      router.push('/cuenta');
    });
    return () => {
      cancelled = true;
    };
  }, [loaded, me?.registered, router]);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: nav.today }} />
      <Tabs.Screen name="lecturas" options={{ title: nav.readings }} />
      <Tabs.Screen name="biblia" options={{ title: nav.bible }} />
      <Tabs.Screen name="ranking" options={{ title: nav.ranking }} />
      <Tabs.Screen name="progreso" options={{ title: nav.progress }} />
    </Tabs>
  );
}

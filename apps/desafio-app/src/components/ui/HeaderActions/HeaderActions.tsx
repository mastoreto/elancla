import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useParticipant } from '../../../context';
import { useMessages } from '../../../hooks/useMessages';
import { challengeColors, font } from '../../../theme';
import { RoundButton } from '../RoundButton';

interface HeaderActionsProps {
  /** `onColor` on the sky header of "Today". */
  tone?: 'white' | 'onColor';
}

const SIZE = 42;

const headerActionsStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZE / 2,
    borderWidth: 2,
    borderColor: challengeColors.ink,
    backgroundColor: challengeColors.sun,
  },
  initial: { ...font.extrabold, color: challengeColors.ink, fontSize: 17 },
});

/** The round buttons on the right of every tab's header: reminders, account and settings. */
export function HeaderActions({
  tone = 'white',
}: HeaderActionsProps): React.JSX.Element {
  const router = useRouter();
  const { messages } = useMessages();
  const { me } = useParticipant();
  const { nav } = messages;
  // A registered person sees their initial; everyone else the person glyph.
  const initial = me?.registered
    ? (me.displayName || me.email || '').charAt(0).toUpperCase()
    : '';
  return (
    <View style={headerActionsStyles.row}>
      <RoundButton
        icon="bell"
        label={nav.notifications}
        onPress={() => router.push('/notificaciones')}
        size={SIZE}
        strokeWidth={2}
        tone={tone}
      />
      {initial ? (
        <Pressable
          accessibilityLabel={nav.account}
          accessibilityRole="button"
          hitSlop={4}
          onPress={() => router.push('/cuenta')}
          style={headerActionsStyles.avatar}
        >
          <Text style={headerActionsStyles.initial}>{initial}</Text>
        </Pressable>
      ) : (
        <RoundButton
          icon="user"
          label={nav.account}
          onPress={() => router.push('/cuenta')}
          size={SIZE}
          strokeWidth={2}
          tone={tone}
        />
      )}
      <RoundButton
        icon="settings"
        label={nav.settings}
        onPress={() => router.push('/configuracion')}
        size={SIZE}
        strokeWidth={2}
        tone={tone}
      />
    </View>
  );
}

import { summarizeAchievements } from '@ancla/contracts/challenges/challengeAchievements';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useParticipant } from '../../../../context';
import { useMessages } from '../../../../hooks';
import { challengeColors, radii } from '../../../../theme';
import type { ChallengeDays } from '../../../../utils/challengeDays';
import { formatDaysCount } from '../../../../utils/formatDaysCount';
import { interpolate } from '../../../../utils/interpolate';

interface ProgressTeaserProps {
  days: ChallengeDays;
}

const progressTeaserStyles = StyleSheet.create({
  container: {
    gap: 4,
    borderRadius: radii.card,
    backgroundColor: challengeColors.ink,
    paddingHorizontal: 24,
    paddingVertical: 18,
  },
  pressed: { opacity: 0.85 },
  text: { color: challengeColors.paper, fontSize: 16, lineHeight: 22 },
  link: { color: challengeColors.sky, fontSize: 15, fontWeight: '700' },
});

/** A summary of the participant's progress that leads to "My challenge". */
export function ProgressTeaser({
  days,
}: ProgressTeaserProps): React.JSX.Element {
  const { locale, messages } = useMessages();
  const router = useRouter();
  const { progress } = useParticipant();
  const entries = progress?.entries ?? [];
  const summary = summarizeAchievements({
    readDays: entries.map((entry) => entry.day),
    latestAvailableDay: days.latestAvailableDay,
    totalDays: days.totalDays,
    quizDays: entries
      .filter((entry) => entry.quizAnswers !== null)
      .map((entry) => entry.day),
  });
  const { participant } = messages;
  const text =
    entries.length === 0
      ? participant.teaserStart
      : interpolate(participant.teaserProgress, {
          read: entries.length,
          total: days.totalDays,
          streak: formatDaysCount(locale, participant, summary.currentStreak),
        });
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.navigate('/mi-desafio')}
      style={({ pressed }) => [
        progressTeaserStyles.container,
        pressed && progressTeaserStyles.pressed,
      ]}
    >
      <Text style={progressTeaserStyles.text}>{text}</Text>
      <Text style={progressTeaserStyles.link}>{participant.seeProgress} →</Text>
    </Pressable>
  );
}

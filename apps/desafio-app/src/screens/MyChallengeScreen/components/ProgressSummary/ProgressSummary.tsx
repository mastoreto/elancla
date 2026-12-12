import type { PublicChallengeEditionDto } from '@ancla/contracts';
import { summarizeAchievements } from '@ancla/contracts/challenges/challengeAchievements';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { Image, StyleSheet, Text, View } from 'react-native';
import { apiBaseUrl } from '../../../../config';
import { useParticipant } from '../../../../context';
import { useMessages } from '../../../../hooks';
import type { AppMessages } from '../../../../i18n';
import { challengeColors, displayFont, radii } from '../../../../theme';
import type { ChallengeDays } from '../../../../utils/challengeDays';
import {
  achievementLabel,
  editionAchievements,
} from '../../../../utils/editionAchievements';
import { formatDaysCount } from '../../../../utils/formatDaysCount';
import { interpolate } from '../../../../utils/interpolate';
import { resolveMediaUrl } from '../../../../utils/resolveMediaUrl';

interface ProgressSummaryProps {
  days: ChallengeDays;
  badge: PublicChallengeEditionDto['badge'];
  messages: AppMessages;
}

const BADGE_SIZE = 96;

const progressSummaryStyles = StyleSheet.create({
  container: { gap: 20 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  stat: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: 2,
    borderRadius: radii.card,
    backgroundColor: challengeColors.sun,
    padding: 16,
  },
  statLabel: {
    color: challengeColors.ink,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statValue: { ...displayFont, color: challengeColors.ink, fontSize: 26 },
  title: { color: challengeColors.ink, fontSize: 20, fontWeight: '800' },
  achievements: { gap: 8 },
  achievement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: challengeColors.sky,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  achievementLocked: { borderColor: challengeColors.bark, opacity: 0.5 },
  achievementText: {
    flex: 1,
    color: challengeColors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  badgeImage: { width: BADGE_SIZE, height: BADGE_SIZE },
  badgeLocked: { opacity: 0.3 },
  badgeText: { flex: 1, gap: 4 },
  badgeName: { color: challengeColors.ink, fontSize: 16, fontWeight: '800' },
  badgeNote: { color: challengeColors.bark, fontSize: 14 },
});

/** Days read, streaks, points, achievements and the badge of the edition. */
export function ProgressSummary({
  days,
  badge,
  messages,
}: ProgressSummaryProps): React.JSX.Element {
  const { progress } = useParticipant();
  const { participant: text } = messages;
  const { locale } = useMessages();
  const entries = progress?.entries ?? [];
  const summary = summarizeAchievements({
    readDays: entries.map((entry) => entry.day),
    latestAvailableDay: days.latestAvailableDay,
    totalDays: days.totalDays,
    quizDays: entries
      .filter((entry) => entry.quizAnswered)
      .map((entry) => entry.day),
  });
  const earned = new Set<string>(summary.achievements);
  const badgeImage = badge?.image.at(-1);
  const stats = [
    [
      text.daysRead,
      interpolate(text.daysReadValue, {
        read: entries.length,
        total: days.totalDays,
      }),
    ],
    [text.currentStreak, formatDaysCount(locale, text, summary.currentStreak)],
    [text.longestStreak, formatDaysCount(locale, text, summary.longestStreak)],
    [text.points, formatPoints(progress?.points.total ?? 0, locale)],
  ] as const;

  return (
    <View style={progressSummaryStyles.container}>
      <View style={progressSummaryStyles.stats}>
        {stats.map(([label, value]) => (
          <View key={label} style={progressSummaryStyles.stat}>
            <Text style={progressSummaryStyles.statLabel}>{label}</Text>
            <Text style={progressSummaryStyles.statValue}>{value}</Text>
          </View>
        ))}
      </View>
      <Text accessibilityRole="header" style={progressSummaryStyles.title}>
        {text.achievementsTitle}
      </Text>
      <View style={progressSummaryStyles.achievements}>
        {editionAchievements(days.totalDays).map((id) => {
          const isEarned = earned.has(id);
          return (
            <View
              accessibilityLabel={`${achievementLabel(id, text)}${isEarned ? '' : `: ${text.achievementLocked}`}`}
              accessible
              key={id}
              style={[
                progressSummaryStyles.achievement,
                !isEarned && progressSummaryStyles.achievementLocked,
              ]}
            >
              <Text>{isEarned ? '★' : '☆'}</Text>
              <Text style={progressSummaryStyles.achievementText}>
                {achievementLabel(id, text)}
              </Text>
            </View>
          );
        })}
      </View>
      {badge && badgeImage ? (
        <View style={progressSummaryStyles.badge}>
          <Image
            accessibilityLabel={badge.name}
            source={{ uri: resolveMediaUrl(badgeImage.url, apiBaseUrl) }}
            style={[
              progressSummaryStyles.badgeImage,
              !summary.challengeCompleted && progressSummaryStyles.badgeLocked,
            ]}
          />
          <View style={progressSummaryStyles.badgeText}>
            <Text style={progressSummaryStyles.badgeName}>
              {text.badgeTitle}
            </Text>
            <Text style={progressSummaryStyles.badgeNote}>
              {badge.name} ·{' '}
              {summary.challengeCompleted ? text.badgeEarned : text.badgeLocked}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

import type { PublicChallengeEditionDto } from '@ancla/contracts';
import { achievementProgress } from '@ancla/contracts/challenges/achievementProgress';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../../../components/Icon';
import { ProgressBar } from '../../../../components/ui';
import { apiBaseUrl } from '../../../../config';
import type { AppMessages } from '../../../../i18n';
import { challengeColors, font } from '../../../../theme';
import { achievedOnDay } from '../../../../utils/achievedOnDay';
import {
  achievementLabel,
  editionAchievements,
} from '../../../../utils/editionAchievements';
import type { EditionProgress } from '../../../../utils/editionProgress';
import { interpolate } from '../../../../utils/interpolate';
import { resolveMediaUrl } from '../../../../utils/resolveMediaUrl';
import { achievementLook, Medal } from '../Medal';

interface AchievementsViewProps {
  standing: EditionProgress;
  badge: PublicChallengeEditionDto['badge'];
  messages: AppMessages;
}

const BADGE = 96;

const achievementsViewStyles = StyleSheet.create({
  container: { gap: 24 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    borderRadius: 28,
    backgroundColor: challengeColors.ink,
    padding: 22,
  },
  badgeCircle: {
    width: BADGE,
    height: BADGE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BADGE / 2,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,250,240,0.5)',
  },
  badgeEarned: {
    width: BADGE,
    height: BADGE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BADGE / 2,
    borderWidth: 3,
    borderColor: challengeColors.paper,
    backgroundColor: challengeColors.sun,
  },
  badgeImage: { width: BADGE, height: BADGE },
  badgeText: { flex: 1, gap: 8 },
  badgeTitle: { ...font.extrabold, color: challengeColors.paper, fontSize: 18 },
  badgeNote: {
    ...font.regular,
    color: 'rgba(255,250,240,0.85)',
    fontSize: 14,
    lineHeight: 20,
  },
  section: { gap: 12 },
  sectionTitle: { ...font.extrabold, color: challengeColors.ink, fontSize: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  earned: {
    flexBasis: '47%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 10,
    borderRadius: 24,
    backgroundColor: challengeColors.surface,
    paddingHorizontal: 14,
    paddingVertical: 16,
    boxShadow: '0 4px 12px rgba(31,42,48,0.06)',
  },
  earnedLabel: {
    ...font.extrabold,
    color: challengeColors.ink,
    fontSize: 15,
    lineHeight: 19,
    textAlign: 'center',
  },
  earnedWhen: { ...font.bold, color: challengeColors.bark, fontSize: 12 },
  upcoming: { gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(31,42,48,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: 'rgba(31,42,48,0.06)',
  },
  rowText: { flex: 1, gap: 6 },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between' },
  rowLabel: { ...font.bold, color: challengeColors.ink, fontSize: 15 },
  rowCount: { ...font.bold, color: challengeColors.bark, fontSize: 13 },
});

/** "Logros": the edition's badge, the medals earned and how far the next ones are. */
export function AchievementsView({
  standing,
  badge,
  messages,
}: AchievementsViewProps): React.JSX.Element {
  const { participant, progress: text } = messages;
  const { summary, days, readDays } = standing;
  const earnedIds = new Set<string>(summary.achievements);
  const all = editionAchievements(days.totalDays, {
    constancy: standing.dailyRelease,
  });
  const earned = all.filter((id) => earnedIds.has(id));
  // Spending the grace save loses constancy for good: it is no longer something to aim for.
  const locked = all.filter(
    (id) => !earnedIds.has(id) && !(id === 'constancy' && standing.grace.used)
  );
  const badgeImage = badge?.image.at(-1);
  const input = {
    readDays,
    longestStreak: summary.longestStreak,
    quizCount: standing.quizDays.length,
    totalDays: days.totalDays,
    graceUsed: standing.grace.used,
  };
  const toGo = days.totalDays - readDays.size;

  return (
    <View style={achievementsViewStyles.container}>
      <View accessible style={achievementsViewStyles.badge}>
        {summary.challengeCompleted && badgeImage ? (
          <Image
            accessibilityLabel={badge?.name}
            source={{ uri: resolveMediaUrl(badgeImage.url, apiBaseUrl) }}
            style={achievementsViewStyles.badgeImage}
          />
        ) : summary.challengeCompleted ? (
          // Earned without an uploaded image: the sun medal of the design.
          <View style={achievementsViewStyles.badgeEarned}>
            <Icon
              color={challengeColors.ink}
              name="star"
              size={44}
              strokeWidth={2.2}
            />
          </View>
        ) : (
          <View style={achievementsViewStyles.badgeCircle}>
            <Icon color={challengeColors.sun} name="lock" size={40} />
          </View>
        )}
        <View style={achievementsViewStyles.badgeText}>
          <Text style={achievementsViewStyles.badgeTitle}>
            {participant.badgeTitle}
          </Text>
          <Text style={achievementsViewStyles.badgeNote}>
            {summary.challengeCompleted
              ? [badge?.name, participant.badgeEarned]
                  .filter(Boolean)
                  .join(' · ')
              : interpolate(text.badgeText, { count: toGo })}
          </Text>
          <ProgressBar
            trackColor="rgba(255,250,240,0.18)"
            value={days.totalDays ? readDays.size / days.totalDays : 0}
          />
        </View>
      </View>
      {earned.length > 0 ? (
        <View style={achievementsViewStyles.section}>
          <Text
            accessibilityRole="header"
            style={achievementsViewStyles.sectionTitle}
          >
            {text.earned}
          </Text>
          <View style={achievementsViewStyles.grid}>
            {earned.map((id) => {
              const day = achievedOnDay(id, {
                readDays,
                quizDays: standing.quizDays,
                totalDays: days.totalDays,
              });
              return (
                <View accessible key={id} style={achievementsViewStyles.earned}>
                  <Medal id={id} />
                  <Text style={achievementsViewStyles.earnedLabel}>
                    {achievementLabel(id, participant)}
                  </Text>
                  {day ? (
                    <Text style={achievementsViewStyles.earnedWhen}>
                      {interpolate(text.earnedOn, { day })}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
      {locked.length > 0 ? (
        <View style={achievementsViewStyles.upcoming}>
          <Text
            accessibilityRole="header"
            style={achievementsViewStyles.sectionTitle}
          >
            {text.upcoming}
          </Text>
          {locked.map((id) => {
            const { current, target } = achievementProgress(id, input);
            return (
              <View accessible key={id} style={achievementsViewStyles.row}>
                <View style={achievementsViewStyles.rowIcon}>
                  <Icon
                    color={challengeColors.bark}
                    name={achievementLook(id).icon}
                    strokeWidth={2.2}
                  />
                </View>
                <View style={achievementsViewStyles.rowText}>
                  <View style={achievementsViewStyles.rowHead}>
                    <Text style={achievementsViewStyles.rowLabel}>
                      {achievementLabel(id, participant)}
                    </Text>
                    <Text style={achievementsViewStyles.rowCount}>
                      {interpolate(text.daysReadValue, {
                        read: current,
                        total: target,
                      })}
                    </Text>
                  </View>
                  <ProgressBar value={target ? current / target : 0} />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

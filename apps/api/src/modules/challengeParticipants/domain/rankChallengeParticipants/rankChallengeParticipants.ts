import { challengeWeekOf, QUIZ_LEAVE_PENALTY } from "@ancla/contracts";
import {
  type ScoredContent,
  type ScoredParticipant,
  scoreParticipantDays,
  sumDaysByWeek,
} from "../scoreParticipantWeeks";

export interface RankableParticipant extends ScoredParticipant {
  id: string;
  displayName: string | null;
  email: string | null;
  showNameInRanking: boolean;
  /** Carried to the ranked row, for the church filter and the admin detail. */
  churchId?: string | null;
  lastSeenAt?: Date;
}

export interface RankedParticipant {
  /** Standard competition ranking: equal points share a position, the next one is skipped. */
  position: number;
  participantId: string;
  displayName: string | null;
  email: string | null;
  showNameInRanking: boolean;
  readings: number;
  quizzes: number;
  correctAnswers: number;
  /** Times they left a quiz, and what that took off (leaves x 7.5). */
  leaves: number;
  penaltyPoints: number;
  /** Days that counted half: completed late after the grace save was spent. */
  halvedDays: number;
  points: number;
  churchId: string | null;
  lastSeenAt: Date | null;
  /** Points earned on each day read inside the period asked for, by day number. */
  dayPoints: { day: number; points: number }[];
}

interface Tally extends Omit<RankedParticipant, "position"> {
  lastActivityAt: number;
}

/**
 * Scores every participant and orders them by points (best first). Ties keep a stable order: who
 * reached the points earlier first, then by id. `week` undefined = the whole edition.
 * Pure: loading the data is the caller's job.
 */
export function rankChallengeParticipants(input: {
  contents: readonly ScoredContent[];
  participants: readonly RankableParticipant[];
  defaultLocale: string;
  week?: number;
}): RankedParticipant[] {
  const tallies = input.participants.map((participant): Tally => {
    const days = scoreParticipantDays(
      input.contents,
      participant,
      input.defaultLocale,
    );
    const weeks = sumDaysByWeek(days);
    const tally: Tally = {
      participantId: participant.id,
      displayName: participant.displayName,
      email: participant.email,
      showNameInRanking: participant.showNameInRanking,
      readings: 0,
      quizzes: 0,
      correctAnswers: 0,
      leaves: 0,
      penaltyPoints: 0,
      halvedDays: 0,
      points: 0,
      churchId: participant.churchId ?? null,
      lastSeenAt: participant.lastSeenAt ?? null,
      dayPoints: days
        .filter(
          (day) =>
            input.week === undefined || challengeWeekOf(day.day) === input.week,
        )
        .map(({ day, points }) => ({ day, points }))
        .sort((a, b) => a.day - b.day),
      lastActivityAt: Number.POSITIVE_INFINITY,
    };
    let lastActivityAt = Number.NEGATIVE_INFINITY;
    for (const [week, score] of weeks) {
      if (input.week !== undefined && input.week !== week) continue;
      tally.readings += score.readings;
      tally.quizzes += score.quizzes;
      tally.correctAnswers += score.correctAnswers;
      tally.leaves += score.leaves;
      tally.penaltyPoints += score.leaves * QUIZ_LEAVE_PENALTY;
      tally.halvedDays += score.halvedDays;
      tally.points += score.points;
      if (score.lastActivityAt) {
        lastActivityAt = Math.max(
          lastActivityAt,
          score.lastActivityAt.getTime(),
        );
      }
    }
    if (tally.points > 0) tally.lastActivityAt = lastActivityAt;
    return tally;
  });
  tallies.sort(
    (a, b) =>
      b.points - a.points ||
      a.lastActivityAt - b.lastActivityAt ||
      a.participantId.localeCompare(b.participantId),
  );
  let position = 0;
  return tallies.map(({ lastActivityAt: _ignored, ...tally }, index) => {
    if (index === 0 || tally.points !== tallies[index - 1]?.points) {
      position = index + 1;
    }
    return { position, ...tally };
  });
}

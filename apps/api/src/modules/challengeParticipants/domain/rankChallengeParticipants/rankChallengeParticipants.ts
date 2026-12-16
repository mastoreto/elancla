import { QUIZ_LEAVE_PENALTY } from "@ancla/contracts";
import {
  type ScoredContent,
  type ScoredParticipant,
  scoreParticipantWeeks,
} from "../scoreParticipantWeeks";

export interface RankableParticipant extends ScoredParticipant {
  id: string;
  displayName: string | null;
  email: string | null;
  showNameInRanking: boolean;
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
    const weeks = scoreParticipantWeeks(
      input.contents,
      participant,
      input.defaultLocale,
    );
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

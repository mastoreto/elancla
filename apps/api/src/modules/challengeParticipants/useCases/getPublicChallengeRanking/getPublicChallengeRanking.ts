import {
  challengeWeekOf,
  challengeWeeksIn,
  PUBLIC_RANKING_SIZE,
  type PublicChallengeRankingDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { ValidationError } from "../../../../core/errors";
import { findShownEditionRow, releaseAt } from "../../../challenges";
import { getChallengeRanking } from "../getChallengeRanking";

/**
 * The public ranking of the active edition (D-62): the ten best with points, names only when the
 * participant opted in, and the caller's own place when they have points. Without an active
 * edition it is empty.
 */
export async function getPublicChallengeRanking(input: {
  organizationId: string;
  /** The calling participant, when the request carried a valid token. */
  participantId: string | undefined;
  week: number | undefined;
  now: Date;
}): Promise<PublicChallengeRankingDto> {
  const week = input.week ?? null;
  // Between editions, the final ranking of the last one that ran.
  const shown = await findShownEditionRow(db, input.organizationId);
  if (!shown) return { week, currentWeek: null, weeks: 0, top: [] };
  const { edition } = shown;
  const ranking = await getChallengeRanking({
    organizationId: input.organizationId,
    editionId: edition.id,
    week: input.week,
  });
  const weeks = challengeWeeksIn(Math.max(0, ...ranking.days));
  if (week !== null && week > weeks) {
    throw new ValidationError("That week is outside the edition", [
      { path: "week", message: `The edition has ${weeks} weeks` },
    ]);
  }
  const released = ranking.days.filter(
    (day) =>
      releaseAt(edition, day, ranking.timezone).getTime() <=
      input.now.getTime(),
  );
  const ranked = ranking.rows.filter((row) => row.points > 0);
  const mine = ranked.find((row) => row.participantId === input.participantId);
  return {
    week,
    currentWeek: challengeWeekOf(Math.max(1, ...released)),
    weeks,
    top: ranked.slice(0, PUBLIC_RANKING_SIZE).map((row) => ({
      position: row.position,
      name: row.showNameInRanking ? row.displayName : null,
      points: row.points,
    })),
    ...(mine ? { me: { position: mine.position, points: mine.points } } : {}),
  };
}

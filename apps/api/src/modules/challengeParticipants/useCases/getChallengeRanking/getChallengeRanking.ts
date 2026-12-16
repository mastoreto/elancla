import type { ChallengeDevotionalSnapshot } from "@ancla/contracts";
import { listDevotionalRows } from "../../../challenges";
import { listLiveSnapshots } from "../../../editorial";
import { findOrganizationLocales } from "../../../public";
import {
  listRankingParticipantRows,
  toRecoveryKind,
  toScoredAttemptRow,
} from "../../data";
import {
  type RankedParticipant,
  rankChallengeParticipants,
  type ScoredContent,
} from "../../domain";

export interface ChallengeRanking {
  /** Everyone who could rank, best first; people without points are at the end. */
  rows: RankedParticipant[];
  /** The days of the edition's contents, for the callers that need weeks or release dates. */
  days: number[];
  timezone: string;
}

/**
 * The ranking of an edition: every participant scored in memory from the live revisions of its
 * contents. `week` undefined = the total of the edition.
 *
 * ponytail: loads every candidate participant with their progress rows of the edition and scores
 * them here. Fine up to a few thousand participants x the edition's days (tens of thousands of
 * rows per request); past that, move the aggregation to SQL (grading needs the quiz of the live
 * snapshot, so it would join a points table or materialize per-row points at write time).
 */
export async function getChallengeRanking(input: {
  organizationId: string;
  editionId: string;
  week?: number;
  /** Only the members of these churches (plan 1.15); omitted = everyone. */
  churchIds?: readonly string[];
}): Promise<ChallengeRanking> {
  const [organization, devotionals, live] = await Promise.all([
    findOrganizationLocales(input.organizationId),
    listDevotionalRows(input.organizationId, input.editionId),
    listLiveSnapshots(input.organizationId, "CHALLENGE_DEVOTIONAL"),
  ]);
  const ids = new Set(devotionals.map((row) => row.id));
  const contents = live
    .filter((row) => ids.has(row.entityId))
    .map((row): ScoredContent => {
      const snapshot = row.snapshot as unknown as ChallengeDevotionalSnapshot;
      return {
        devotionalId: row.entityId,
        day: snapshot.day,
        kind: snapshot.kind ?? "article",
        translations: snapshot.translations,
      };
    });
  const defaultLocale = organization?.defaultLocale ?? "es";
  const participants = await listRankingParticipantRows(
    input.organizationId,
    contents.map((content) => content.devotionalId),
    input.churchIds,
  );
  return {
    rows: rankChallengeParticipants({
      contents,
      participants: participants.map(
        ({ quizAttempts, progress, ...participant }) => ({
          ...participant,
          progress: progress.map((row) => ({
            ...row,
            recovery: toRecoveryKind(row.recovery),
          })),
          attempts: quizAttempts.map(toScoredAttemptRow),
        }),
      ),
      defaultLocale,
      week: input.week,
    }),
    days: contents.map((content) => content.day),
    timezone: organization?.timezone ?? "UTC",
  };
}

import { z } from "zod";

/*
 * What the CRM sees of the participants (D-62): registered people, for support, and totals of
 * everyone. Anonymous participants never appear one by one.
 */

export const challengeParticipantListItemDto = z.strictObject({
  id: z.uuid(),
  displayName: z.string().nullable(),
  email: z.string(),
  registeredAt: z.iso.datetime({ offset: true }),
  lastSeenAt: z.iso.datetime({ offset: true }),
  /** Days read in the edition being looked at. */
  daysRead: z.number().int().min(0),
  completed: z.boolean(),
});
export type ChallengeParticipantListItemDto = z.infer<
  typeof challengeParticipantListItemDto
>;

export const challengeParticipantListDto = z.strictObject({
  items: z.array(challengeParticipantListItemDto),
});
export type ChallengeParticipantListDto = z.infer<
  typeof challengeParticipantListDto
>;

export const challengeParticipantsQuery = z.object({
  editionId: z.uuid(),
  /** Matches email or name. */
  search: z.string().trim().max(120).optional(),
});

/** `GET /challenges/stats`: usage totals of an edition, anonymous people included. */
export const challengeStatsDto = z.strictObject({
  participants: z.number().int().min(0),
  registered: z.number().int().min(0),
  byClient: z.strictObject({
    web: z.number().int().min(0),
    android: z.number().int().min(0),
  }),
  readToday: z.number().int().min(0),
  completed: z.number().int().min(0),
  /** How many people finished each week (1-based). */
  weeks: z.array(
    z.strictObject({
      week: z.number().int().min(1),
      completed: z.number().int().min(0),
    }),
  ),
  pushSubscriptions: z.number().int().min(0),
});
export type ChallengeStatsDto = z.infer<typeof challengeStatsDto>;

export const challengeStatsQuery = z.object({ editionId: z.uuid() });

import { z } from "zod";
import { revisionSummaryDto } from "../editorial";
import { DEVOTIONAL_TITLE_MAX_LENGTH } from "./challengeConstants";

/** `POST /challenges/devotionals`: a devotional starts as a draft with its title. */
export const createChallengeDevotionalBody = z.strictObject({
  editionId: z.uuid(),
  title: z.string().trim().min(1).max(DEVOTIONAL_TITLE_MAX_LENGTH),
});
export type CreateChallengeDevotionalBody = z.infer<
  typeof createChallengeDevotionalBody
>;

export const createChallengeDevotionalResponse = z.strictObject({
  id: z.uuid(),
});
export type CreateChallengeDevotionalResponse = z.infer<
  typeof createChallengeDevotionalResponse
>;

export const challengeDevotionalsQuery = z.object({ editionId: z.uuid() });

/**
 * Row of the CRM devotionals table. The fields come from the working revision (else the live one)
 * and are null before they are filled.
 */
export const challengeDevotionalListItemDto = z.strictObject({
  id: z.uuid(),
  editionId: z.uuid(),
  day: z.number().int().nullable(),
  /** Title in the organization's default language. */
  title: z.string().nullable(),
  publishAt: z.iso.datetime({ offset: true }).nullable(),
  authorProfileId: z.uuid().nullable(),
  live: revisionSummaryDto.nullable(),
  working: revisionSummaryDto.nullable(),
});
export type ChallengeDevotionalListItemDto = z.infer<
  typeof challengeDevotionalListItemDto
>;

export const challengeDevotionalListDto = z.strictObject({
  items: z.array(challengeDevotionalListItemDto),
});
export type ChallengeDevotionalListDto = z.infer<
  typeof challengeDevotionalListDto
>;

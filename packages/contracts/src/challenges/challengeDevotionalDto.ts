import { z } from "zod";
import { revisionSummaryDto } from "../editorial";
import {
  CHALLENGE_DEVOTIONAL_KINDS,
  DEVOTIONAL_TITLE_MAX_LENGTH,
} from "./challengeConstants";

/** `POST /challenges/devotionals`: a devotional starts as a draft with its title. */
export const createChallengeDevotionalBody = z.strictObject({
  editionId: z.uuid(),
  title: z.string().trim().min(1).max(DEVOTIONAL_TITLE_MAX_LENGTH),
  /** A reading, or a quiz that takes a day of its own. */
  kind: z.enum(CHALLENGE_DEVOTIONAL_KINDS).default("article"),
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
  kind: z.enum(CHALLENGE_DEVOTIONAL_KINDS),
  /** Title in the organization's default language. */
  title: z.string().nullable(),
  /** Slug in the default language of the published revision; null while it was never published. */
  slug: z.string().nullable(),
  /** When it becomes visible, from the edition's release mode; null before it has a day. */
  releaseAt: z.iso.datetime({ offset: true }).nullable(),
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

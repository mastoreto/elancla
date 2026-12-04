import { z } from "zod";

const personOption = z.strictObject({ id: z.uuid(), name: z.string() });

/** What the editor of one post offers to point at, scoped to the user asking. */
export const postOptionsDto = z.strictObject({
  /** Blog authors, plus the creator's own profile. */
  authors: z.array(personOption),
  /** The creator's person profile: the default author. */
  creatorAuthorId: z.uuid().nullable(),
  /** The user may not pick the author: it is the creator's (only the admin changes it). */
  authorLocked: z.boolean(),
  /** Other posts for "related": the published ones and the user's own visible ones. */
  relatable: z.array(z.strictObject({ id: z.uuid(), title: z.string() })),
});
export type PostOptionsDto = z.infer<typeof postOptionsDto>;

import type { ChallengeDevotionalSnapshot } from "@ancla/contracts";
import type { GoLiveContext } from "../../editorialTypes";
import { InvalidDevotionalAuthorError } from "../errors";

/** The author is a person of the organization holding the DEVOTIONAL_AUTHOR role (400 `invalid_author`). */
export async function assertDevotionalAuthorValid({
  tx,
  organizationId,
  snapshot,
}: GoLiveContext): Promise<void> {
  const { authorProfileId } =
    snapshot as unknown as ChallengeDevotionalSnapshot;
  const author = await tx.personProfile.findFirst({
    where: {
      id: authorProfileId,
      organizationId,
      roles: { some: { context: "DEVOTIONAL_AUTHOR" } },
    },
    select: { id: true },
  });
  if (!author) throw new InvalidDevotionalAuthorError();
}

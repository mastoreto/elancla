import type { ChallengeDevotionalSnapshot } from "@ancla/contracts";
import { figureMediaIds } from "../../../../blog/domain";
import type { GoLiveContext } from "../../editorialTypes";
import { assertMediaValid } from "../../media";

/** The cover and the figures of every language are finished content images of the organization. */
export function assertDevotionalMediaValid(
  context: GoLiveContext,
): Promise<void> {
  const snapshot = context.snapshot as unknown as ChallengeDevotionalSnapshot;
  const figures = Object.values(snapshot.translations).flatMap((translation) =>
    figureMediaIds(translation.body ?? {}),
  );
  const cover = snapshot.cover ? [snapshot.cover.mediaId] : [];
  return assertMediaValid(
    context,
    [...cover, ...figures],
    "The cover and the figures must be finished content images of the organization",
  );
}

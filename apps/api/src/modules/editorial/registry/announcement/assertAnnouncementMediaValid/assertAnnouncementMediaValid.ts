import type { AnnouncementSnapshot } from "@ancla/contracts";
import type { GoLiveContext } from "../../editorialTypes";
import { assertMediaValid } from "../../media";

/** The image must be a finished content image of the organization (400 `invalid_media`). */
export async function assertAnnouncementMediaValid(
  context: GoLiveContext,
): Promise<void> {
  const { imageMediaId } = context.snapshot as unknown as AnnouncementSnapshot;
  await assertMediaValid(
    context,
    imageMediaId ? [imageMediaId] : [],
    "The image must be a finished content image of the organization",
  );
}

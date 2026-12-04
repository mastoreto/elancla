import type { EditorialStateDto, SermonListItemDto } from "@ancla/contracts";

/** The state the list shows: the version in progress, else the one on the site, else a draft. */
export function sermonEffectiveState(
  sermon: Pick<SermonListItemDto, "live" | "working">,
): EditorialStateDto {
  return sermon.working?.state ?? sermon.live?.state ?? "draft";
}

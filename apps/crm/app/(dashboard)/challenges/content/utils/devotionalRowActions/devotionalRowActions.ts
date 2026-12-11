import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";

export type DevotionalActionId = "edit" | "view-site" | "pause" | "resume" | "history" | "delete";

export interface DevotionalActionAccess {
  canPublish: boolean;
  canDelete: boolean;
}

/**
 * What can be done to a devotional from its row, in menu order. Like a blog post: a published one
 * can be paused, a paused one with nothing in progress resumed (resuming is publishing again, so
 * with a newer revision in progress the editor is the place), and only one that never went live
 * can be deleted (the API refuses it otherwise).
 */
export function devotionalRowActions(
  { live, working }: Pick<ChallengeDevotionalListItemDto, "live" | "working">,
  access: DevotionalActionAccess,
  isVisible: boolean,
): DevotionalActionId[] {
  const actions: DevotionalActionId[] = ["edit"];
  if (isVisible) actions.push("view-site");
  if (access.canPublish && live?.state === "published") actions.push("pause");
  if (access.canPublish && live?.state === "paused" && working === null) actions.push("resume");
  actions.push("history");
  if (access.canDelete && live === null) actions.push("delete");
  return actions;
}

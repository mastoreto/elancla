import type { ChallengeEditionDto } from "@ancla/contracts";

export type EditionActionId =
  | "view"
  | "edit"
  | "activate"
  | "pause"
  | "resume"
  | "extend"
  | "delete";

export interface EditionActionAccess {
  canEdit: boolean;
  canPublish: boolean;
  canDelete: boolean;
}

/**
 * What can be done to an edition from its row, in menu order. Pausing is available while it is
 * live and resuming once it was paused; any other edition is activated. Deleting needs it to have
 * no content (the API refuses it otherwise).
 */
export function editionRowActions(
  edition: Pick<ChallengeEditionDto, "status" | "devotionalCount">,
  access: EditionActionAccess,
): EditionActionId[] {
  const actions: EditionActionId[] = ["view"];
  if (access.canEdit) actions.push("edit");
  if (access.canPublish) actions.push(publishAction(edition.status));
  if (access.canEdit) actions.push("extend");
  if (access.canDelete && edition.devotionalCount === 0) actions.push("delete");
  return actions;
}

function publishAction(status: ChallengeEditionDto["status"]): EditionActionId {
  if (status === "live") return "pause";
  return status === "paused" ? "resume" : "activate";
}

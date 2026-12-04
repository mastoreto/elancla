import type { NewsletterIssueDto } from "@ancla/contracts";
import type { ActionState, IssueActionPlan, IssuePermissions } from "../../types";

const SAVE_FIRST_HINT = "Guarda el borrador para poder previsualizar, probar o enviar.";
const NOTICES = {
  SENT: "Este envío ya se mandó: queda como historial y no se puede editar.",
  SENDING:
    "Este envío está en curso: quedaron suscriptores sin recibirlo. Ya no se puede editar, pero puedes reanudarlo.",
  NO_PERMISSION: "Estás en modo lectura: tu rol no puede editar envíos.",
};

function visibleWhen(allowed: boolean, enabled: boolean): ActionState {
  if (!allowed) return "hidden";
  return enabled ? "enabled" : "disabled";
}

function readOnlyNotice(issue: NewsletterIssueDto | null, canEdit: boolean): string | null {
  if (issue?.status === "SENT") return NOTICES.SENT;
  if (issue?.status === "SENDING") return NOTICES.SENDING;
  return issue && !canEdit ? NOTICES.NO_PERMISSION : null;
}

/** Decides which actions the editor shows and which are enabled. */
export function resolveIssueActions(input: {
  /** `null` for the new-issue screen. */
  issue: NewsletterIssueDto | null;
  dirty: boolean;
  permissions: IssuePermissions;
}): IssueActionPlan {
  const { issue, dirty, permissions } = input;
  const isDraft = issue === null || issue.status === "DRAFT";
  const editable = issue === null ? permissions.create : isDraft && permissions.edit;
  // Review and send work on what is stored, so they need a saved draft without pending changes.
  const saved = issue !== null && !dirty;
  // Nothing to review or send before the first save: the editor offers them once it exists.
  const stored = issue !== null;
  const preview = visibleWhen(permissions.edit && stored, saved);
  const test = visibleWhen(permissions.edit && isDraft && stored, saved);
  const send = visibleWhen(permissions.publish && isDraft && stored, saved);
  const needsSave = issue === null || [preview, test, send].some((state) => state === "disabled");

  return {
    editable,
    save: visibleWhen(editable, dirty || issue === null),
    preview,
    test,
    send,
    resume: visibleWhen(permissions.publish && issue?.status === "SENDING", true),
    remove: visibleWhen(issue !== null && isDraft && permissions.delete, true),
    hint: editable && needsSave ? SAVE_FIRST_HINT : null,
    notice: readOnlyNotice(issue, permissions.edit),
  };
}

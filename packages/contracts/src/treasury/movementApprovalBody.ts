import { z } from "zod";
import {
  APPROVAL_DECISIONS,
  MOVEMENT_NOTE_MAX_LENGTH,
} from "./movementConstants";
import { optionalTextSchema } from "./movementFields";

/** A board member's vote on a pending expense (D-69). */
export const movementApprovalBody = z.strictObject({
  decision: z.enum(APPROVAL_DECISIONS),
  comment: optionalTextSchema(MOVEMENT_NOTE_MAX_LENGTH).default(null),
});
export type MovementApprovalBody = z.infer<typeof movementApprovalBody>;

export const attachMovementFileBody = z.strictObject({
  /** A finalized `voucherDocument` the user uploaded through `/media/uploads`. */
  mediaFileId: z.uuid(),
});
export type AttachMovementFileBody = z.infer<typeof attachMovementFileBody>;

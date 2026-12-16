import { z } from "zod";
import {
  APPROVAL_DECISIONS,
  MOVEMENT_DIRECTIONS,
  MOVEMENT_DOCUMENT_STATUSES,
  MOVEMENT_DOCUMENT_TYPES,
  MOVEMENT_KINDS,
  MOVEMENT_PAYMENT_METHODS,
  MOVEMENT_STATUSES,
} from "./movementConstants";

/** A decimal string with 4 decimals, e.g. "1500.0000". */
const money = z.string();

/** One entry of the ledger as the list shows it. Dates of the operation are `YYYY-MM-DD`. */
export const movementDto = z.strictObject({
  id: z.uuid(),
  /** MOV-2026-000123 */
  code: z.string(),
  kind: z.enum(MOVEMENT_KINDS),
  direction: z.enum(MOVEMENT_DIRECTIONS),
  status: z.enum(MOVEMENT_STATUSES),
  operationDate: z.iso.date(),
  createdAt: z.iso.datetime(),
  /** The operation date is still ahead: it does not count in balances until then. */
  scheduled: z.boolean(),
  accountId: z.uuid(),
  accountName: z.string(),
  fundId: z.uuid(),
  fundName: z.string(),
  categoryId: z.uuid().nullable(),
  categoryName: z.string().nullable(),
  currency: z.string(),
  amount: money,
  concept: z.string(),
  description: z.string().nullable(),
  counterpartyName: z.string().nullable(),
  counterpartyTaxId: z.string().nullable(),
  paymentMethod: z.enum(MOVEMENT_PAYMENT_METHODS).nullable(),
  paymentReference: z.string().nullable(),
  documentType: z.enum(MOVEMENT_DOCUMENT_TYPES).nullable(),
  documentNumber: z.string().nullable(),
  documentStatus: z.enum(MOVEMENT_DOCUMENT_STATUSES).nullable(),
  documentNote: z.string().nullable(),
  billedToOrganization: z.boolean(),
  signedByName: z.string().nullable(),
  budgetApproved: z.boolean(),
  isConfidential: z.boolean(),
  hasDesignationNote: z.boolean(),
  transferGroupId: z.uuid().nullable(),
  /** Set on a counter-entry: the entry it cancels. */
  voidsMovementId: z.uuid().nullable(),
  /** Set on a cancelled entry: its counter-entry (none when it was cancelled while pending). */
  voidedByMovementId: z.uuid().nullable(),
  voided: z.boolean(),
  createdById: z.uuid().nullable(),
  createdByName: z.string().nullable(),
  attachmentCount: z.number().int(),
  version: z.number().int(),
});
export type MovementDto = z.infer<typeof movementDto>;

/** What an edit may change; the previous state is kept as one of these (RF-05). */
export const movementSnapshotDto = z.strictObject({
  concept: z.string(),
  description: z.string().nullable(),
  counterpartyName: z.string().nullable(),
  counterpartyTaxId: z.string().nullable(),
  categoryId: z.uuid().nullable(),
  fundId: z.uuid(),
  documentType: z.enum(MOVEMENT_DOCUMENT_TYPES).nullable(),
  documentNumber: z.string().nullable(),
  documentStatus: z.enum(MOVEMENT_DOCUMENT_STATUSES).nullable(),
  documentNote: z.string().nullable(),
  billedToOrganization: z.boolean(),
  signedByName: z.string().nullable(),
});
export type MovementSnapshotDto = z.infer<typeof movementSnapshotDto>;

export const movementRevisionDto = z.strictObject({
  id: z.uuid(),
  /** The `version` of the movement this is the state of. */
  version: z.number().int(),
  reason: z.string(),
  snapshot: movementSnapshotDto,
  editedById: z.uuid().nullable(),
  editedByName: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type MovementRevisionDto = z.infer<typeof movementRevisionDto>;

export const movementApprovalDto = z.strictObject({
  id: z.uuid(),
  userId: z.uuid().nullable(),
  userName: z.string().nullable(),
  decision: z.enum(APPROVAL_DECISIONS),
  comment: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type MovementApprovalDto = z.infer<typeof movementApprovalDto>;

export const movementAttachmentDto = z.strictObject({
  id: z.uuid(),
  /** Pass it to `GET /media/{id}/download` or to the attachment download route. */
  mediaFileId: z.uuid(),
  fileName: z.string(),
  contentType: z.string(),
  size: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
});
export type MovementAttachmentDto = z.infer<typeof movementAttachmentDto>;

export const movementDetailDto = movementDto.extend({
  /** Null when the note is confidential and the reader may not see it (see `designationNoteHidden`). */
  designationNote: z.string().nullable(),
  designationNoteHidden: z.boolean(),
  voidedAt: z.iso.datetime().nullable(),
  voidReason: z.string().nullable(),
  /** Votes needed to post a pending expense (the setting today). */
  approvalQuorum: z.number().int(),
  revisions: z.array(movementRevisionDto),
  approvals: z.array(movementApprovalDto),
  attachments: z.array(movementAttachmentDto),
  /** The other entry of a transfer, the entry a counter-entry cancels or its counter-entry. */
  linked: z.array(movementDto),
});
export type MovementDetailDto = z.infer<typeof movementDetailDto>;

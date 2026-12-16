import type { MovementDetailDto, MovementSnapshotDto } from "@ancla/contracts";
import type {
  ApprovalRow,
  AttachmentRow,
  MovementRow,
  RevisionRow,
} from "../../data";
import {
  DECISION_TO_WIRE,
  DOCUMENT_STATUS_TO_WIRE,
  DOCUMENT_TYPE_TO_WIRE,
  toMovementDto,
} from "../toMovementDto";

interface DetailInput {
  row: MovementRow;
  revisions: RevisionRow[];
  approvals: ApprovalRow[];
  attachments: AttachmentRow[];
  linked: MovementRow[];
  approvalQuorum: number;
  today: string;
  /** Whether the reader may see the comment of a confidential designated offering. */
  revealConfidentialNote: boolean;
}

/** The editable part of an entry, as an edit keeps it (RF-05). */
export function toMovementSnapshot(row: MovementRow): MovementSnapshotDto {
  return {
    concept: row.concept,
    description: row.description,
    counterpartyName: row.counterpartyName,
    counterpartyTaxId: row.counterpartyTaxId,
    categoryId: row.categoryId,
    fundId: row.fundId,
    documentType: row.documentType
      ? DOCUMENT_TYPE_TO_WIRE[row.documentType]
      : null,
    documentNumber: row.documentNumber,
    documentStatus: row.documentStatus
      ? DOCUMENT_STATUS_TO_WIRE[row.documentStatus]
      : null,
    documentNote: row.documentNote,
    billedToOrganization: row.billedToOrganization,
    signedByName: row.signedByName,
  };
}

export function toMovementDetailDto(input: DetailInput): MovementDetailDto {
  const { row, today } = input;
  const hidden = row.isConfidential && !input.revealConfidentialNote;
  return {
    ...toMovementDto(row, today),
    designationNote: hidden ? null : row.designationNote,
    designationNoteHidden: hidden && row.designationNote !== null,
    voidedAt: row.voidedAt?.toISOString() ?? null,
    voidReason: row.voidReason,
    approvalQuorum: input.approvalQuorum,
    revisions: input.revisions.map((revision) => ({
      id: revision.id,
      version: revision.version,
      reason: revision.reason,
      snapshot: revision.snapshot as MovementSnapshotDto,
      editedById: revision.editedById,
      editedByName: revision.editedBy?.name ?? null,
      createdAt: revision.createdAt.toISOString(),
    })),
    approvals: input.approvals.map((approval) => ({
      id: approval.id,
      userId: approval.userId,
      userName: approval.user?.name ?? null,
      decision: DECISION_TO_WIRE[approval.decision],
      comment: approval.comment,
      createdAt: approval.createdAt.toISOString(),
    })),
    attachments: input.attachments.map((attachment) => ({
      id: attachment.id,
      mediaFileId: attachment.mediaFileId,
      fileName: attachment.mediaFile.originalName,
      contentType: attachment.mediaFile.contentType,
      size: attachment.mediaFile.size,
      createdAt: attachment.createdAt.toISOString(),
    })),
    linked: input.linked.map((linked) => toMovementDto(linked, today)),
  };
}

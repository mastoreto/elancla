import type { db, Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

const userName = { select: { name: true } } as const;

export type RevisionRow = Prisma.MovementRevisionGetPayload<{
  include: { editedBy: typeof userName };
}>;
export type ApprovalRow = Prisma.MovementApprovalGetPayload<{
  include: { user: typeof userName };
}>;
export type AttachmentRow = Prisma.MovementAttachmentGetPayload<{
  include: {
    mediaFile: {
      select: { originalName: true; contentType: true; size: true };
    };
  };
}>;

export function listRevisionRows(
  client: Client,
  movementId: string,
): Promise<RevisionRow[]> {
  return client.movementRevision.findMany({
    where: { movementId },
    include: { editedBy: userName },
    orderBy: { version: "asc" },
  });
}

export function listApprovalRows(
  client: Client,
  movementId: string,
): Promise<ApprovalRow[]> {
  return client.movementApproval.findMany({
    where: { movementId },
    include: { user: userName },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

export function listAttachmentRows(
  client: Client,
  movementId: string,
): Promise<AttachmentRow[]> {
  return client.movementAttachment.findMany({
    where: { movementId },
    include: {
      mediaFile: {
        select: { originalName: true, contentType: true, size: true },
      },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

export function createRevisionRow(
  tx: Prisma.TransactionClient,
  data: Prisma.MovementRevisionUncheckedCreateInput,
): Promise<unknown> {
  return tx.movementRevision.create({ data });
}

export function createApprovalRow(
  tx: Prisma.TransactionClient,
  data: Prisma.MovementApprovalUncheckedCreateInput,
): Promise<unknown> {
  return tx.movementApproval.create({ data });
}

export async function countVotes(
  tx: Prisma.TransactionClient,
  movementId: string,
): Promise<{ approvals: number; rejections: number }> {
  const groups = await tx.movementApproval.groupBy({
    by: ["decision"],
    where: { movementId },
    _count: { _all: true },
  });
  const count = (decision: "APPROVE" | "REJECT"): number =>
    groups.find((group) => group.decision === decision)?._count._all ?? 0;
  return { approvals: count("APPROVE"), rejections: count("REJECT") };
}

export function findAttachmentRow(
  client: Client,
  input: { organizationId: string; movementId: string; id: string },
): Promise<{ id: string; mediaFileId: string } | null> {
  return client.movementAttachment.findFirst({
    where: {
      id: input.id,
      movementId: input.movementId,
      movement: { organizationId: input.organizationId },
    },
    select: { id: true, mediaFileId: true },
  });
}

export function countAttachments(
  tx: Prisma.TransactionClient,
  movementId: string,
): Promise<number> {
  return tx.movementAttachment.count({ where: { movementId } });
}

export function createAttachmentRow(
  tx: Prisma.TransactionClient,
  data: Prisma.MovementAttachmentUncheckedCreateInput,
): Promise<unknown> {
  return tx.movementAttachment.create({ data });
}

/** A voucher the user uploaded and finalized, free to be attached (a file backs one movement). */
export function findAttachableMediaFile(
  tx: Prisma.TransactionClient,
  input: { organizationId: string; id: string; uploadedById: string },
): Promise<{ id: string; attached: { id: string } | null } | null> {
  return tx.mediaFile
    .findFirst({
      where: {
        id: input.id,
        organizationId: input.organizationId,
        purpose: "voucherDocument",
        status: "ready",
        uploadedById: input.uploadedById,
      },
      select: {
        id: true,
        movementAttachments: { select: { id: true }, take: 1 },
      },
    })
    .then((file) =>
      file
        ? { id: file.id, attached: file.movementAttachments[0] ?? null }
        : null,
    );
}

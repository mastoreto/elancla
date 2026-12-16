import { db, Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

export const HOST_CHURCH_CODE = "ANCLA7";
const HOST_CHURCH = {
  name: "El Ancla",
  country: "UY",
  city: "Montevideo",
  address: "",
  dedupeKey: "host",
} as const;

export type ChurchRow = Prisma.ChallengeChurchGetPayload<object>;
export type AdminRow = Prisma.ChallengeAdminGetPayload<object>;

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002";

/** An active church by its code (a hidden one cannot be joined). */
export function findActiveChurchByCode(
  client: Client,
  organizationId: string,
  code: string,
): Promise<ChurchRow | null> {
  return client.challengeChurch.findFirst({
    where: { organizationId, code, status: "ACTIVE" },
  });
}

export function findChurchById(
  client: Client,
  organizationId: string,
  id: string,
): Promise<ChurchRow | null> {
  return client.challengeChurch.findFirst({ where: { id, organizationId } });
}

export function findChurchByDedupeKey(
  client: Client,
  organizationId: string,
  dedupeKey: string,
): Promise<ChurchRow | null> {
  return client.challengeChurch.findUnique({
    where: { organizationId_dedupeKey: { organizationId, dedupeKey } },
  });
}

/**
 * The host church (El Ancla) of an organization. The migration creates it where the challenge
 * already ran; a church that never had one gets it on first use.
 */
export async function ensureHostChurch(
  client: Client,
  organizationId: string,
  newCode: () => string,
): Promise<ChurchRow> {
  const existing = await client.challengeChurch.findFirst({
    where: { organizationId, isHost: true },
  });
  if (existing) return existing;
  const taken = await client.challengeChurch.findUnique({
    where: { code: HOST_CHURCH_CODE },
    select: { id: true },
  });
  try {
    return await client.challengeChurch.create({
      data: {
        organizationId,
        ...HOST_CHURCH,
        code: taken ? newCode() : HOST_CHURCH_CODE,
        isHost: true,
      },
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    return client.challengeChurch.findFirstOrThrow({
      where: { organizationId, isHost: true },
    });
  }
}

/** Creates a church; `null` when the code was taken in the meantime (the caller retries). */
export async function createChurchRow(
  client: Client,
  data: Prisma.ChallengeChurchUncheckedCreateInput,
): Promise<ChurchRow | null> {
  try {
    return await client.challengeChurch.create({ data });
  } catch (error) {
    if (isUniqueViolation(error)) return null;
    throw error;
  }
}

export function countChurchesCreatedSince(
  client: Client,
  participantId: string,
  since: Date,
): Promise<number> {
  return client.challengeChurch.count({
    where: { createdByParticipantId: participantId, createdAt: { gte: since } },
  });
}

export function setParticipantChurch(
  client: Client,
  participantId: string,
  churchId: string | null,
  now: Date,
): Promise<unknown> {
  return client.challengeParticipant.update({
    where: { id: participantId },
    data: { churchId, churchJoinedAt: churchId ? now : null },
  });
}

export function findAdminOf(
  client: Client,
  participantId: string,
): Promise<AdminRow | null> {
  return client.challengeAdmin.findUnique({ where: { participantId } });
}

/** One role per person: a new one replaces the old. */
export function saveAdmin(
  client: Client,
  input: {
    organizationId: string;
    participantId: string;
    role: "CHALLENGE" | "CHURCH";
    churchId: string | null;
  },
): Promise<AdminRow> {
  return client.challengeAdmin.upsert({
    where: { participantId: input.participantId },
    create: input,
    update: { role: input.role, churchId: input.churchId },
  });
}

export function deleteAdmin(
  client: Client,
  participantId: string,
): Promise<unknown> {
  return client.challengeAdmin.deleteMany({ where: { participantId } });
}

/** Church admins lose the role when they leave the church it belongs to. */
export function deleteChurchAdminOutside(
  client: Client,
  participantId: string,
  keepChurchId: string | null,
): Promise<unknown> {
  return client.challengeAdmin.deleteMany({
    where: {
      participantId,
      role: "CHURCH",
      ...(keepChurchId ? { churchId: { not: keepChurchId } } : {}),
    },
  });
}

export function listAdminRows(
  client: Client,
  where: Prisma.ChallengeAdminWhereInput,
) {
  return client.challengeAdmin.findMany({
    where,
    orderBy: { createdAt: "asc" },
    select: {
      participantId: true,
      role: true,
      participant: { select: { displayName: true, email: true } },
      church: { select: { name: true } },
    },
  });
}

/** Churches an administrator can look at, the host first. */
export function listChurchRows(
  client: Client,
  organizationId: string,
  ids?: readonly string[],
) {
  return client.challengeChurch.findMany({
    where: { organizationId, ...(ids ? { id: { in: [...ids] } } : {}) },
    orderBy: [{ isHost: "desc" }, { name: "asc" }],
    include: { _count: { select: { participants: true } } },
  });
}

export function updateChurchRow(
  client: Client,
  id: string,
  data: Prisma.ChallengeChurchUpdateInput,
): Promise<ChurchRow> {
  return client.challengeChurch.update({ where: { id }, data });
}

export function findChurchOfParticipant(
  client: Client,
  participantId: string,
): Promise<ChurchRow | null> {
  return client.challengeChurch.findFirst({
    where: { participants: { some: { id: participantId } } },
  });
}

/** An account of the challenge by its email, with its church, for adding an administrator. */
export function findParticipantForAdmin(
  client: Client,
  organizationId: string,
  email: string,
) {
  return client.challengeParticipant.findFirst({
    where: { organizationId, email, emailVerifiedAt: { not: null } },
    select: { id: true, churchId: true },
  });
}

/** Attempts with leaves or a flag in an edition, inside some churches, newest first. */
export function listPenaltyAttemptRows(input: {
  organizationId: string;
  editionId: string;
  churchIds: readonly string[];
  take: number;
}) {
  return db.challengeQuizAttempt.findMany({
    where: {
      submittedAt: { not: null },
      devotional: {
        organizationId: input.organizationId,
        editionId: input.editionId,
      },
      participant: { churchId: { in: [...input.churchIds] } },
      OR: [{ leaves: { isEmpty: false } }, { flagReason: { not: null } }],
    },
    orderBy: [{ submittedAt: "desc" }, { id: "asc" }],
    take: input.take,
    select: {
      id: true,
      participantId: true,
      devotionalId: true,
      leaves: true,
      flagReason: true,
      forgivenAt: true,
      submittedAt: true,
      participant: {
        select: {
          displayName: true,
          email: true,
          church: { select: { name: true } },
        },
      },
    },
  });
}

/** An attempt whose participant belongs to one of the churches. */
export function findAttemptInChurches(
  organizationId: string,
  attemptId: string,
  churchIds: readonly string[],
) {
  return db.challengeQuizAttempt.findFirst({
    where: {
      id: attemptId,
      submittedAt: { not: null },
      participant: { organizationId, churchId: { in: [...churchIds] } },
    },
  });
}

export function markAttemptForgiven(
  attemptId: string,
  data: {
    forgivenAt: Date;
    forgivenBy: string;
    penaltyPoints: number;
    points: number;
  },
): Promise<unknown> {
  return db.challengeQuizAttempt.update({ where: { id: attemptId }, data });
}

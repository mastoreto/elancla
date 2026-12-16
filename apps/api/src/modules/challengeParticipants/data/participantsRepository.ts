import {
  type ChallengeReminderSettings,
  type ParticipantClient,
  parseChallengeReminders,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

const CLIENT_COLUMN = { web: "WEB", android: "ANDROID" } as const;
/** `lastSeenAt` is refreshed at most this often, so reads do not write on every request. */
const LAST_SEEN_PRECISION_MS = 3_600_000;

export const PARTICIPANT_SELECT = {
  id: true,
  organizationId: true,
  email: true,
  emailVerifiedAt: true,
  displayName: true,
  locale: true,
  showNameInRanking: true,
  churchId: true,
} as const;

export type ParticipantRow = Prisma.ChallengeParticipantGetPayload<{
  select: typeof PARTICIPANT_SELECT;
}>;

export async function createParticipantRow(
  tx: Prisma.TransactionClient,
  input: {
    organizationId: string;
    client: ParticipantClient;
    locale: string;
    tokenHash: string;
  },
): Promise<ParticipantRow> {
  return tx.challengeParticipant.create({
    data: {
      organizationId: input.organizationId,
      client: CLIENT_COLUMN[input.client],
      locale: input.locale,
      tokens: { create: { tokenHash: input.tokenHash } },
    },
    select: PARTICIPANT_SELECT,
  });
}

export function addParticipantToken(
  client: Client,
  participantId: string,
  tokenHash: string,
): Promise<unknown> {
  return client.challengeParticipantToken.create({
    data: { participantId, tokenHash },
  });
}

/** The participant a device token belongs to, only inside the church of the site key. */
export async function findParticipantByTokenHash(
  organizationId: string,
  tokenHash: string,
): Promise<ParticipantRow | null> {
  const row = await db.challengeParticipantToken.findUnique({
    where: { tokenHash },
    select: { participant: { select: PARTICIPANT_SELECT } },
  });
  if (!row || row.participant.organizationId !== organizationId) return null;
  return row.participant;
}

export async function touchParticipant(id: string, now: Date): Promise<void> {
  await db.challengeParticipant.updateMany({
    where: {
      id,
      lastSeenAt: { lt: new Date(now.getTime() - LAST_SEEN_PRECISION_MS) },
    },
    data: { lastSeenAt: now },
  });
}

export function updateParticipantRow(
  client: Client,
  id: string,
  data: Prisma.ChallengeParticipantUpdateInput,
): Promise<ParticipantRow> {
  return client.challengeParticipant.update({
    where: { id },
    data,
    select: PARTICIPANT_SELECT,
  });
}

export async function findReminderSettings(
  id: string,
): Promise<ChallengeReminderSettings> {
  const row = await db.challengeParticipant.findUniqueOrThrow({
    where: { id },
    select: { reminders: true, releaseNotice: true },
  });
  return {
    reminders: parseChallengeReminders(row.reminders),
    releaseNotice: row.releaseNotice,
  };
}

export async function saveReminderSettings(
  id: string,
  settings: ChallengeReminderSettings,
): Promise<void> {
  await db.challengeParticipant.update({
    where: { id },
    data: {
      reminders: settings.reminders,
      releaseNotice: settings.releaseNotice,
    },
  });
}

export async function deleteParticipantRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<boolean> {
  const { count } = await client.challengeParticipant.deleteMany({
    where: { id, organizationId },
  });
  return count > 0;
}

export function findParticipantByEmail(
  client: Client,
  organizationId: string,
  email: string,
): Promise<ParticipantRow | null> {
  return client.challengeParticipant.findFirst({
    where: { organizationId, email },
    select: PARTICIPANT_SELECT,
  });
}

/**
 * Moves what an anonymous device did to the participant it signs in as, then removes the
 * anonymous one: days read already by the target keep their first reading.
 */
export async function mergeParticipantInto(
  tx: Prisma.TransactionClient,
  fromId: string,
  intoId: string,
): Promise<void> {
  const moved = await tx.challengeProgress.findMany({
    where: { participantId: fromId },
    select: {
      devotionalId: true,
      readAt: true,
      quizAnswers: true,
      recovery: true,
    },
  });
  if (moved.length > 0) {
    await tx.challengeProgress.createMany({
      data: moved.map((row) => ({
        participantId: intoId,
        devotionalId: row.devotionalId,
        readAt: row.readAt,
        quizAnswers: row.quizAnswers ?? undefined,
        recovery: row.recovery,
      })),
      skipDuplicates: true,
    });
  }
  // One attempt per day: the target's own stands, the rest of the anonymous device's move over.
  const taken = await tx.challengeQuizAttempt.findMany({
    where: { participantId: intoId },
    select: { devotionalId: true },
  });
  await tx.challengeQuizAttempt.updateMany({
    where: {
      participantId: fromId,
      devotionalId: { notIn: taken.map((attempt) => attempt.devotionalId) },
    },
    data: { participantId: intoId },
  });
  // One grace save per edition: the target's own stands, the rest move over.
  const spent = await tx.challengeStreakGrace.findMany({
    where: { participantId: intoId },
    select: { editionId: true },
  });
  await tx.challengeStreakGrace.updateMany({
    where: {
      participantId: fromId,
      editionId: { notIn: spent.map((grace) => grace.editionId) },
    },
    data: { participantId: intoId },
  });
  await tx.challengePushSubscription.updateMany({
    where: { participantId: fromId },
    data: { participantId: intoId },
  });
  await mergeReminderSettings(tx, fromId, intoId);
  await moveChurchMembership(tx, fromId, intoId);
  await tx.challengeParticipant.delete({ where: { id: fromId } });
}

/** The target's own reminders stand; the anonymous device's move over only when it has none. */
async function mergeReminderSettings(
  tx: Prisma.TransactionClient,
  fromId: string,
  intoId: string,
): Promise<void> {
  const [from, into] = await Promise.all([
    tx.challengeParticipant.findUniqueOrThrow({
      where: { id: fromId },
      select: { reminders: true, releaseNotice: true },
    }),
    tx.challengeParticipant.findUniqueOrThrow({
      where: { id: intoId },
      select: { reminders: true, releaseNotice: true },
    }),
  ]);
  const reminders = parseChallengeReminders(into.reminders);
  await tx.challengeParticipant.update({
    where: { id: intoId },
    data: {
      reminders:
        reminders.length > 0
          ? reminders
          : parseChallengeReminders(from.reminders),
      releaseNotice: into.releaseNotice || from.releaseNotice,
    },
  });
}

/**
 * The target keeps its own church; when it has none it takes the one the anonymous device had.
 * The admin role follows only to a target without one (a person has a single role).
 */
async function moveChurchMembership(
  tx: Prisma.TransactionClient,
  fromId: string,
  intoId: string,
): Promise<void> {
  const [from, into] = await Promise.all([
    tx.challengeParticipant.findUnique({
      where: { id: fromId },
      select: {
        churchId: true,
        churchJoinedAt: true,
        admin: { select: { id: true } },
      },
    }),
    tx.challengeParticipant.findUnique({
      where: { id: intoId },
      select: { churchId: true, admin: { select: { id: true } } },
    }),
  ]);
  if (!from || !into) return;
  if (from.churchId && !into.churchId) {
    await tx.challengeParticipant.update({
      where: { id: intoId },
      data: { churchId: from.churchId, churchJoinedAt: from.churchJoinedAt },
    });
  }
  if (from.admin && !into.admin) {
    await tx.challengeAdmin.update({
      where: { id: from.admin.id },
      data: { participantId: intoId },
    });
  }
}

import type {
  ChallengeEditionTranslation,
  ChallengeReleaseMode,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";

type Client = Prisma.TransactionClient | typeof db;

const EDITION_INCLUDE = {
  translations: true,
  _count: { select: { devotionals: true } },
} as const;

export type EditionRow = Prisma.ChallengeEditionGetPayload<{
  include: typeof EDITION_INCLUDE;
}>;

/** The columns of an edition the CRM edits (dates already as `Date`). */
export interface EditionFields {
  year: number;
  startsOn: Date;
  endsOn: Date;
  readings: Prisma.InputJsonValue;
  coverMediaId: string | null;
  coverAlt: string | null;
  badgeMediaId: string | null;
  reminderDefaultHour: number;
  releaseMode: ChallengeReleaseMode;
  releaseHour: number;
  translations: Record<string, ChallengeEditionTranslation>;
}

const translationRows = (
  translations: Record<string, ChallengeEditionTranslation>,
) =>
  Object.entries(translations).map(([locale, translation]) => ({
    locale,
    ...translation,
  }));

/** The latest year first. */
export function listEditionRows(organizationId: string): Promise<EditionRow[]> {
  return forOrganization(db, organizationId).challengeEdition.findMany({
    include: EDITION_INCLUDE,
    orderBy: { year: "desc" },
  });
}

export function findEditionRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<EditionRow | null> {
  return client.challengeEdition.findFirst({
    where: { id, organizationId },
    include: EDITION_INCLUDE,
  });
}

export function findEditionByYear(
  client: Client,
  organizationId: string,
  year: number,
) {
  return client.challengeEdition.findFirst({
    where: { organizationId, year },
    select: { id: true },
  });
}

export function createEditionRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  { translations, ...fields }: EditionFields,
): Promise<EditionRow> {
  return tx.challengeEdition.create({
    data: {
      organizationId,
      ...fields,
      translations: { create: translationRows(translations) },
    },
    include: EDITION_INCLUDE,
  });
}

/** Replaces the fields and translations if nobody saved after `version`; `false` when stale. */
export async function replaceEditionIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  { translations, ...fields }: EditionFields,
): Promise<boolean> {
  const { count } = await tx.challengeEdition.updateMany({
    where,
    data: { ...fields, version: { increment: 1 } },
  });
  if (count === 0) return false;
  await tx.challengeEditionTranslation.deleteMany({
    where: { editionId: where.id },
  });
  await tx.challengeEditionTranslation.createMany({
    data: translationRows(translations).map((row) => ({
      ...row,
      editionId: where.id,
    })),
  });
  return true;
}

export async function deleteEditionRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<void> {
  await tx.challengeEdition.deleteMany({ where: { id, organizationId } });
}

export function findActiveEditionRow(client: Client, organizationId: string) {
  return client.challengeEdition.findFirst({
    where: { organizationId, isActive: true },
    include: EDITION_INCLUDE,
  });
}

/**
 * The edition the challenge site shows: the active one or, between editions, the last one that
 * ran (activated once and since paused), read-only. A draft that was never activated never shows.
 */
export async function findShownEditionRow(
  client: Client,
  organizationId: string,
): Promise<{ edition: EditionRow; archived: boolean } | null> {
  const active = await findActiveEditionRow(client, organizationId);
  if (active) return { edition: active, archived: false };
  const last = await client.challengeEdition.findFirst({
    where: { organizationId, isActive: false, firstActivatedAt: { not: null } },
    orderBy: { endsOn: "desc" },
    include: EDITION_INCLUDE,
  });
  return last ? { edition: last, archived: true } : null;
}

/** Clears the active edition (the partial unique index allows one per church). */
export async function deactivateEditions(
  tx: Prisma.TransactionClient,
  organizationId: string,
): Promise<void> {
  await tx.challengeEdition.updateMany({
    where: { organizationId, isActive: true },
    data: { isActive: false },
  });
}

export async function activateEdition(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<void> {
  await tx.challengeEdition.updateMany({
    where: { id, organizationId },
    data: { isActive: true },
  });
  // Only the first activation is recorded: it tells a paused edition from a draft.
  await tx.challengeEdition.updateMany({
    where: { id, organizationId, firstActivatedAt: null },
    data: { firstActivatedAt: new Date() },
  });
}

/** Moves the end date if nobody saved after `version`; `false` when stale. */
export async function extendEditionIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  endsOn: Date,
): Promise<boolean> {
  const { count } = await tx.challengeEdition.updateMany({
    where,
    data: { endsOn, version: { increment: 1 } },
  });
  return count > 0;
}

/** The church's time zone: "today" and the release hour are read on its wall clock. */
export async function findOrganizationTimezone(
  client: Client,
  organizationId: string,
): Promise<string> {
  const organization = await client.organization.findUnique({
    where: { id: organizationId },
    select: { timezone: true },
  });
  return organization?.timezone ?? "UTC";
}

export interface DevotionalRow {
  id: string;
  editionId: string;
}

export function listDevotionalRows(
  organizationId: string,
  editionId?: string,
): Promise<DevotionalRow[]> {
  return forOrganization(db, organizationId).challengeDevotional.findMany({
    where: editionId ? { editionId } : {},
    select: { id: true, editionId: true },
    orderBy: { id: "asc" },
  });
}

export function findDevotionalRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<DevotionalRow | null> {
  return client.challengeDevotional.findFirst({
    where: { id, organizationId },
    select: { id: true, editionId: true },
  });
}

export function countEditionDevotionals(
  client: Client,
  organizationId: string,
  editionId: string,
): Promise<number> {
  return client.challengeDevotional.count({
    where: { organizationId, editionId },
  });
}

/** A devotional with no content yet: its content goes through the editorial workflow. */
export function createDevotionalRow(
  tx: Prisma.TransactionClient,
  input: {
    organizationId: string;
    editionId: string;
    sanityDocumentId?: string;
  },
): Promise<DevotionalRow> {
  return tx.challengeDevotional.create({
    data: input,
    select: { id: true, editionId: true },
  });
}

export async function deleteDevotionalRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<void> {
  await tx.challengeDevotional.deleteMany({ where: { id, organizationId } });
}

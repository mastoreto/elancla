import type { Prisma, PrismaClient } from "@ancla/db";
import {
  copySnapshot,
  daysBetween,
  shiftDay,
  shiftReadings,
} from "../utils/copyPlan";

export interface EditionCopyInput {
  organizationSlug: string;
  fromYear: number;
  toYear: number;
  /** Day 1 of the copy, date-only (UTC midnight). */
  startsOn: Date;
  /** Makes the copy the active edition (the source stays, paused). */
  activate: boolean;
  /** Runs everything and rolls it back. */
  dryRun: boolean;
  now?: Date;
}

export interface EditionCopyReport {
  editionId: string;
  startsOn: string;
  endsOn: string;
  devotionals: { day: number; slug: string }[];
  questions: number;
  activated: boolean;
}

const DRY_RUN = Symbol("dry run");
const TRANSACTION_TIMEOUT_MS = 120_000;

/**
 * Copies an edition to another year starting on `startsOn`: its texts, readings, live devotionals
 * (slugs with the year appended, quiz links remapped) and question bank. Progress, attempts and
 * ranking are per edition, so the copy starts from zero for everyone. Nothing of the source changes
 * but, with `activate`, that it stops being the active edition.
 */
export async function runEditionCopy(
  db: PrismaClient,
  input: EditionCopyInput,
): Promise<EditionCopyReport> {
  let report: EditionCopyReport | undefined;
  try {
    await db.$transaction(
      async (tx) => {
        report = await copyEdition(tx, input, input.now ?? new Date());
        if (input.dryRun) throw DRY_RUN;
      },
      { timeout: TRANSACTION_TIMEOUT_MS },
    );
  } catch (error) {
    if (error !== DRY_RUN) throw error;
  }
  if (!report) throw new Error("The copy produced no report");
  return report;
}

async function copyEdition(
  tx: Prisma.TransactionClient,
  input: EditionCopyInput,
  now: Date,
): Promise<EditionCopyReport> {
  const organization = await tx.organization.findUnique({
    where: { slug: input.organizationSlug },
    select: { id: true },
  });
  if (!organization) throw new Error(`No church "${input.organizationSlug}"`);
  const organizationId = organization.id;
  const source = await tx.challengeEdition.findFirst({
    where: { organizationId, year: input.fromYear },
    include: { translations: true, devotionals: { select: { id: true } } },
  });
  if (!source) throw new Error(`No ${input.fromYear} edition`);
  const taken = await tx.challengeEdition.findFirst({
    where: { organizationId, year: input.toYear },
    select: { id: true },
  });
  if (taken) throw new Error(`There is already a ${input.toYear} edition`);

  const revisions = await tx.contentRevision.findMany({
    where: {
      organizationId,
      contentType: "CHALLENGE_DEVOTIONAL",
      state: "PUBLISHED",
      entityId: { in: source.devotionals.map((row) => row.id) },
    },
  });
  if (revisions.length === 0) throw new Error("The edition has no live days");
  const lastDay = Math.max(
    ...revisions.map((row) => Number((row.snapshot as { day: number }).day)),
  );
  const shift = daysBetween(source.startsOn, input.startsOn);
  const endsOn = shiftDay(input.startsOn, lastDay - 1);

  const edition = await tx.challengeEdition.create({
    data: {
      organizationId,
      year: input.toYear,
      startsOn: input.startsOn,
      endsOn,
      readings: shiftReadings(
        source.readings as { startsOn: string; endsOn: string }[],
        shift,
        endsOn,
      ) as Prisma.InputJsonValue,
      coverMediaId: source.coverMediaId,
      coverAlt: source.coverAlt,
      badgeMediaId: source.badgeMediaId,
      reminderDefaultHour: source.reminderDefaultHour,
      releaseMode: source.releaseMode,
      releaseHour: source.releaseHour,
      translations: {
        create: source.translations.map((row) => ({
          locale: row.locale,
          title: row.title.replaceAll(
            String(input.fromYear),
            String(input.toYear),
          ),
          subtitle: row.subtitle,
          description: row.description,
          seoDescription: row.seoDescription,
          badgeName: row.badgeName,
        })),
      },
    },
  });

  const copyOf = new Map<string, string>();
  for (const revision of revisions) {
    const row = await tx.challengeDevotional.create({
      data: { organizationId, editionId: edition.id, firstLiveAt: now },
    });
    copyOf.set(revision.entityId, row.id);
  }

  const suffix = String(input.toYear);
  const devotionals: EditionCopyReport["devotionals"] = [];
  for (const revision of revisions) {
    const entityId = copyOf.get(revision.entityId) as string;
    const snapshot = copySnapshot(
      revision.snapshot as Record<string, unknown>,
      suffix,
      copyOf,
    );
    await tx.contentRevision.create({
      data: {
        organizationId,
        contentType: "CHALLENGE_DEVOTIONAL",
        entityId,
        number: 1,
        state: "PUBLISHED",
        snapshot: snapshot as Prisma.InputJsonValue,
        authorId: revision.authorId,
        publishedAt: now,
      },
    });
    const translations = snapshot.translations as Record<
      string,
      { slug: string }
    >;
    devotionals.push({
      day: Number(snapshot.day),
      slug: Object.values(translations)[0]?.slug ?? "",
    });
  }

  const questions = await tx.challengeQuestion.findMany({
    where: {
      devotionalId: { in: [...copyOf.keys()] },
      status: { not: "DISCARDED" },
    },
  });
  await tx.challengeQuestion.createMany({
    data: questions.map((question) => ({
      organizationId,
      devotionalId: copyOf.get(question.devotionalId) as string,
      locale: question.locale,
      level: question.level,
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      source: question.source,
      status: question.status,
      model: question.model,
    })),
  });

  if (input.activate) {
    await tx.challengeEdition.updateMany({
      where: { organizationId, isActive: true },
      data: { isActive: false },
    });
    await tx.challengeEdition.update({
      where: { id: edition.id },
      data: { isActive: true, firstActivatedAt: now },
    });
  }

  return {
    editionId: edition.id,
    startsOn: input.startsOn.toISOString().slice(0, 10),
    endsOn: endsOn.toISOString().slice(0, 10),
    devotionals: devotionals.sort((a, b) => a.day - b.day),
    questions: questions.length,
    activated: input.activate,
  };
}

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { publicChallengeDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../../test/support/apiCaller";
import {
  type ChallengeWorld,
  createChallengeWorld,
} from "../../../../test/support/challengeWorld";
import { createFixtures } from "../../../../test/support/fixtures";
import { runEditionCopy } from "./runEditionCopy";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
let world: ChallengeWorld;
let sourceId = "";
let articleId = "";

const copy = (dryRun: boolean) =>
  runEditionCopy(db, {
    organizationSlug: world.slug,
    fromYear: 2025,
    toYear: 2026,
    startsOn: new Date("2026-12-15T00:00:00Z"),
    activate: true,
    dryRun,
    now: new Date("2026-12-14T12:00:00Z"),
  });

beforeAll(async () => {
  world = await createChallengeWorld(fixtures);
  const source = await world.createEdition(2025, true, {
    startsOn: "2025-01-20",
    releaseMode: "DAILY",
  });
  sourceId = source.id;
  articleId = await world.createDevotional({
    editionId: source.id,
    day: 1,
    slug: "gracia",
  });
  await world.createDevotional({
    editionId: source.id,
    day: 2,
    slug: "repaso",
    kind: "quiz",
    linkedDevotionalId: articleId,
  });
  await db.challengeQuestion.createMany({
    data: ["APPROVED", "PENDING", "DISCARDED"].map((status) => ({
      organizationId: world.organizationId,
      devotionalId: articleId,
      locale: "es",
      level: 1,
      prompt: `¿${status}?`,
      options: ["a", "b", "c"],
      correctIndex: 0,
      source: "AUTHOR" as const,
      status: status as "APPROVED" | "PENDING" | "DISCARDED",
      timesServed: 9,
    })),
  });
});

afterAll(async () => {
  await world.cleanupAudit();
  await fixtures.cleanup();
});

describe("runEditionCopy", () => {
  test("a dry run saves nothing", async () => {
    const report = await copy(true);
    expect(report.devotionals).toHaveLength(2);
    expect(
      await db.challengeEdition.count({
        where: { organizationId: world.organizationId, year: 2026 },
      }),
    ).toBe(0);
  });

  test("the copy starts on the new date with its own slugs, links and questions", async () => {
    const report = await copy(false);
    expect(report).toMatchObject({
      startsOn: "2026-12-15",
      endsOn: "2026-12-16",
      questions: 2,
      activated: true,
      devotionals: [
        { day: 1, slug: "gracia-2026" },
        { day: 2, slug: "repaso-2026" },
      ],
    });

    const editions = await db.challengeEdition.findMany({
      where: { organizationId: world.organizationId },
      include: { translations: true },
      orderBy: { year: "asc" },
    });
    expect(editions.map((row) => [row.year, row.isActive])).toEqual([
      [2025, false],
      [2026, true],
    ]);
    expect(editions[1]?.translations[0]?.title).toBe("Efesios 2026");

    const copied = await db.contentRevision.findMany({
      where: {
        entityId: {
          in: (
            await db.challengeDevotional.findMany({
              where: { editionId: report.editionId },
            })
          ).map((row) => row.id),
        },
      },
    });
    const quiz = copied.find(
      (row) => (row.snapshot as { kind?: string }).kind === "quiz",
    );
    const article = copied.find((row) => row !== quiz);
    expect(
      (quiz?.snapshot as { linkedDevotionalId: string }).linkedDevotionalId,
    ).toBe(article?.entityId);
    const questions = await db.challengeQuestion.findMany({
      where: { devotionalId: article?.entityId },
    });
    expect(
      questions.map((row) => [row.status, row.timesServed]).sort(),
    ).toEqual([
      ["APPROVED", 0],
      ["PENDING", 0],
    ]);
  });

  test("the site shows the copy as the edition to come, and the source is untouched", async () => {
    const response = await call("GET", `/public/v1/${world.slug}/challenge`, {
      headers: { Authorization: `Bearer ${world.challengeKey}` },
    });
    const body = publicChallengeDto.parse(await response.json());
    expect(body.edition).toMatchObject({ year: 2026, archived: false });
    // Days still to come do not show their slug yet.
    expect(body.devotionals.map((item) => [item.day, item.state])).toEqual([
      [1, "next"],
      [2, "next"],
    ]);
    expect(
      await db.challengeDevotional.count({ where: { editionId: sourceId } }),
    ).toBe(2);
  });

  test("it refuses to copy onto a year that already has an edition", async () => {
    await expect(copy(false)).rejects.toThrow("already a 2026 edition");
  });
});

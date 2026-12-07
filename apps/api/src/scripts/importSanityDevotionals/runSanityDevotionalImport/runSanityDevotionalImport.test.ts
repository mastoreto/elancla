import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { ADMIN_ROLE_KEY } from "@ancla/contracts";
import { createDbClient, db } from "@ancla/db";
import { createFixtures } from "../../../../test/support/fixtures";
import { getAuth } from "../../../core/auth";
import { runSanityDevotionalImport } from "./runSanityDevotionalImport";

const fixtures = createFixtures();
const COVER_URL = "https://cdn.sanity.io/images/p/d/cover.jpg";

const paragraph = (text: string) => ({
  _type: "block",
  style: "normal",
  children: [{ _type: "span", text }],
});

const SANITY_DOCUMENTS = [
  {
    _id: "devo-1",
    _createdAt: "2025-01-02T10:00:00Z",
    isPublished: true,
    title: "Bendecidos en Cristo",
    slug: "bendecidos-en-cristo",
    readingTime: 4,
    publishedAt: "2025-01-03T09:00:00Z",
    biblicalPassage: "Efésios 1:1-14",
    cover: { url: COVER_URL, alt: "Una pileta" },
    body: [
      paragraph("Primer párrafo."),
      { _type: "image", url: COVER_URL, alt: "" },
    ],
    author: {
      _id: "a-1",
      name: "Ana Pérez",
      bio: [paragraph("Pastora.")],
      imageUrl: null,
    },
  },
  {
    _id: "devo-2",
    _createdAt: "2025-01-04T10:00:00Z",
    isPublished: false,
    title: "Por gracia",
    slug: null,
    readingTime: null,
    publishedAt: null,
    biblicalPassage: "Efesios 2",
    body: [paragraph("Borrador.")],
    author: { _id: "a-1", name: "ana perez", bio: null, imageUrl: null },
  },
  {
    _id: "devo-3",
    _createdAt: "2025-01-05T10:00:00Z",
    isPublished: false,
    title: "Unidos",
    slug: "unidos",
    readingTime: null,
    publishedAt: null,
    biblicalPassage: "Efesios 3",
    body: [paragraph("Otro borrador.")],
    author: { _id: "a-2", name: "Juan Olivera", bio: null, imageUrl: null },
  },
];
const EXISTING_AUTHOR = "Juan Olivera";

const fakeSanity = (async () =>
  Response.json({ result: SANITY_DOCUMENTS })) as unknown as typeof fetch;
const uploads: string[] = [];

let organizationId = "";
let slug = "";

const runImport = (dryRun: boolean) =>
  runSanityDevotionalImport({
    organizationSlug: slug,
    project: "p",
    dataset: "d",
    dryRun,
    fetch: fakeSanity,
    uploadImage: async (url) => {
      uploads.push(url);
      const id = crypto.randomUUID();
      await db.mediaFile.create({
        data: {
          id,
          organizationId,
          purpose: "contentImage",
          status: "ready",
          key: `${organizationId}/${id}`,
          contentType: "image/jpeg",
          size: 2048,
          originalName: "imagen.jpg",
          variants: [],
        },
      });
      return id;
    },
  });

const counts = async () => ({
  editions: await db.challengeEdition.count({ where: { organizationId } }),
  devotionals: await db.challengeDevotional.count({
    where: { organizationId },
  }),
  people: await db.personProfile.count({ where: { organizationId } }),
});

beforeAll(async () => {
  const organization = await fixtures.createOrganization("devotional-import");
  organizationId = organization.id;
  slug = organization.slug;
  const email = await fixtures.passwordUser(
    getAuth(),
    "devotional-import-admin",
  );
  const user = await db.user.findUniqueOrThrow({ where: { email } });
  const role = await db.role.create({
    data: { organizationId, key: ADMIN_ROLE_KEY, name: "Admin" },
  });
  await db.userRole.create({ data: { userId: user.id, roleId: role.id } });
  await db.personProfile.create({
    data: { organizationId, name: EXISTING_AUTHOR },
  });
});

afterAll(async () => {
  await db.challengeDevotional.deleteMany({ where: { organizationId } });
  await db.challengeEdition.deleteMany({ where: { organizationId } });
  await db.personProfile.deleteMany({ where: { organizationId } });
  await db.mediaFile.deleteMany({ where: { organizationId } });
  // The audit trail cannot be deleted by the runtime role.
  const owner = createDbClient(process.env.DATABASE_MIGRATION_URL as string);
  try {
    await owner.auditLog.deleteMany({ where: { organizationId } });
  } finally {
    await owner.$disconnect();
  }
  await fixtures.cleanup();
});

describe("importSanityDevotionals", () => {
  test("a dry run plans the edition and both devotionals but writes nothing", async () => {
    const report = await runImport(true);
    expect(report.editionsCreated).toEqual([2025]);
    expect(
      report.devotionals.map((d) => [d.sanityId, d.day, d.state, d.newAuthor]),
    ).toEqual([
      ["devo-1", 1, "published", true],
      ["devo-2", 2, "draft", false],
      ["devo-3", 3, "draft", false],
    ]);
    expect(await counts()).toEqual({ editions: 0, devotionals: 0, people: 1 });
    expect(uploads).toEqual([]);
  });

  test("the real run publishes with the original date, keeps drafts and reuses the author", async () => {
    const report = await runImport(false);
    expect(report.devotionals.every((d) => !d.skipped)).toBe(true);
    expect(await counts()).toEqual({ editions: 1, devotionals: 3, people: 2 });
    // The cover and the body image share one upload.
    expect(uploads).toEqual([COVER_URL]);

    const edition = await db.challengeEdition.findFirstOrThrow({
      where: { organizationId },
    });
    expect(edition.year).toBe(2025);
    const devotionals = await db.challengeDevotional.findMany({
      where: { organizationId },
      orderBy: { sanityDocumentId: "asc" },
      select: { sanityDocumentId: true, firstLiveAt: true },
    });
    expect(
      devotionals.map((d) => [d.sanityDocumentId, d.firstLiveAt !== null]),
    ).toEqual([
      ["devo-1", true],
      ["devo-2", false],
      ["devo-3", false],
    ]);
    // The existing person gets the role, with its title.
    const existing = await db.personProfile.findFirstOrThrow({
      where: { organizationId, name: EXISTING_AUTHOR },
      select: {
        roles: {
          select: { context: true, translations: { select: { title: true } } },
        },
      },
    });
    expect(existing.roles).toEqual([
      { context: "DEVOTIONAL_AUTHOR", translations: [{ title: "Autor" }] },
    ]);
    const author = await db.personProfile.findFirstOrThrow({
      where: { organizationId, name: { not: EXISTING_AUTHOR } },
      select: { name: true, roles: { select: { context: true } } },
    });
    expect(author.name).toBe("Ana Pérez");
    expect(author.roles.map((r) => r.context)).toEqual(["DEVOTIONAL_AUTHOR"]);
  });

  test("a second run skips what is already imported", async () => {
    const before = await counts();
    const report = await runImport(false);
    expect(report.editionsReused).toEqual([2025]);
    expect(report.devotionals.every((d) => d.skipped)).toBe(true);
    expect(await counts()).toEqual(before);
  });
});

import { formatPassageIn } from "@ancla/content";
import {
  ADMIN_ROLE_KEY,
  AUDIT_ACTIONS,
  CHALLENGE_RELEASE_DEFAULT_HOUR,
  CHALLENGE_REMINDER_DEFAULT_HOUR,
  type ChallengeDevotionalSnapshot,
  challengeDevotionalSnapshot,
  DEVOTIONAL_EXCERPT_MAX_LENGTH,
  DEVOTIONAL_READING_MINUTES_MAX,
  DEVOTIONAL_SLUG_MAX_LENGTH,
  DEVOTIONAL_TITLE_MAX_LENGTH,
  PERSON_BIO_MAX_LENGTH,
  type SermonPassage,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { auditSourceForSystem, writeAudit } from "../../../core/audit";
import type { AuthenticatedContext, SessionUser } from "../../../core/context";
import { withTransaction } from "../../../core/db";
import {
  createDevotionalRow,
  createEdition,
  findEditionByYear,
} from "../../../modules/challenges";
import {
  createDraftRevision,
  EDITORIAL_TYPES,
  goLiveWorkingRevision,
  isUniqueViolation,
  nextRevisionNumber,
} from "../../../modules/editorial";
import { createPerson } from "../../../modules/people/useCases";
import { findOrganizationSermonConfig } from "../../../modules/sermons";
import type {
  DevotionalImportOptions,
  DevotionalImportReport,
  PlannedDevotional,
  SanityDevotional,
} from "../types";
import {
  assignEditionsAndDays,
  type EditionPlan,
} from "../utils/assignEditionsAndDays";
import {
  fetchSanityDevotionals,
  type PortableTextBlock,
} from "../utils/fetchSanityDevotionals";
import { normalizeText, toSlug } from "../utils/normalizeText";
import { parseBiblicalPassage } from "../utils/parseBiblicalPassage";
import { portableTextToTiptap } from "../utils/portableTextToTiptap";
import {
  createImageUploader,
  type ImageUploader,
} from "../utils/uploadRemoteImage";

/** Who the audit trail says did it. */
export const IMPORT_ACTOR_LABEL = "import:devotionals";
const AUTHOR_ROLE_TITLE = "Autor";
const UNTITLED = "Devocional";

interface Organization {
  id: string;
  defaultLocale: string;
  timezone: string;
}

interface Profile {
  id: string;
  name: string;
  isAuthor: boolean;
}

export interface RunOptions extends DevotionalImportOptions {
  /** Injectable for tests (the real one goes through the media pipeline and the bucket). */
  uploadImage?: ImageUploader;
}

async function loadOrganization(slug: string): Promise<Organization> {
  const organization = await db.organization.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!organization) throw new Error(`There is no organization "${slug}"`);
  const config = await findOrganizationSermonConfig(db, organization.id);
  if (!config)
    throw new Error(`The organization "${slug}" has no locales configured`);
  return {
    id: organization.id,
    defaultLocale: config.defaultLocale,
    timezone: config.timezone,
  };
}

/** The oldest admin stands in as the revisions' author: the engine needs a user, a script has none. */
async function findAuthorUser(organizationId: string): Promise<SessionUser> {
  const user = await db.user.findFirst({
    where: {
      userRoles: { some: { role: { organizationId, key: ADMIN_ROLE_KEY } } },
    },
    orderBy: { id: "asc" },
    select: { id: true, name: true, email: true },
  });
  if (!user)
    throw new Error(
      "The organization has no admin user to author the imported devotionals",
    );
  return user;
}

function systemContext(
  organizationId: string,
  user: SessionUser,
): AuthenticatedContext {
  return {
    requestId: IMPORT_ACTOR_LABEL,
    user,
    organizationId,
    access: {
      isAdmin: true,
      roles: [],
      grants: new Map(),
      ministryIds: [],
      summaryWidgets: [],
      summaryOrder: [],
      sessionPolicy: { persistent: false, maxSessionSeconds: null },
    },
    ip: null,
    userAgent: null,
  };
}

function plainText(
  blocks: readonly PortableTextBlock[] | null | undefined,
): string {
  return (blocks ?? [])
    .map((block) =>
      (block.children ?? []).map((child) => child.text ?? "").join(""),
    )
    .filter((line) => line.trim() !== "")
    .join("\n\n");
}

async function loadProfiles(organizationId: string): Promise<Profile[]> {
  const rows = await db.personProfile.findMany({
    where: { organizationId },
    select: { id: true, name: true, roles: { select: { context: true } } },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    isAuthor: row.roles.some((role) => role.context === "DEVOTIONAL_AUTHOR"),
  }));
}

/** "Efesios" or "Efesios y Colosenses" from the edition's readings; the year when there are none. */
function editionTitle(plan: EditionPlan, locale: string): string {
  const books = [
    ...new Set(
      plan.readings.map((reading) =>
        formatPassageIn({ ...reading.passage, chapter: 1 }, locale).replace(
          / 1$/,
          "",
        ),
      ),
    ),
  ];
  return books.length > 0
    ? books.join(" y ")
    : `Desafío de verano ${plan.year}`;
}

interface ImportContext {
  organization: Organization;
  ctx: AuthenticatedContext;
  dryRun: boolean;
  skipImages: boolean;
  uploadImage: ImageUploader;
  profiles: Profile[];
  editionIds: Map<number, string>;
  images: Map<string, string>;
}

/** The profile of a Sanity author: an exact (normalized) name match, else a new person. */
async function resolveAuthor(
  run: ImportContext,
  author: NonNullable<SanityDevotional["author"]>,
  warnings: string[],
): Promise<{ id: string | null; created: boolean }> {
  const name = (author.name ?? "").trim();
  const matches = run.profiles.filter(
    (profile) => normalizeText(profile.name) === normalizeText(name),
  );
  if (matches.length > 1) {
    warnings.push(
      `More than one person is called "${name}": choose the author by hand`,
    );
    return { id: null, created: false };
  }
  const [match] = matches;
  if (match) {
    if (!match.isAuthor && !run.dryRun) {
      await withTransaction(db, async (tx: Prisma.TransactionClient) => {
        await tx.personRole.create({
          data: {
            personProfileId: match.id,
            context: "DEVOTIONAL_AUTHOR",
            visible: true,
            translations: {
              create: {
                locale: run.organization.defaultLocale,
                title: AUTHOR_ROLE_TITLE,
              },
            },
          },
        });
        await writeAudit(
          tx,
          auditSourceForSystem(run.organization.id, IMPORT_ACTOR_LABEL),
          {
            action: AUDIT_ACTIONS.personProfile.updated,
            entity: { type: "personProfile", id: match.id },
            metadata: {
              entityLabel: match.name,
              addedRole: "devotional-author",
            },
          },
        );
      });
      match.isAuthor = true;
    }
    return { id: match.id, created: false };
  }
  if (run.dryRun) {
    run.profiles.push({ id: `new:${name}`, name, isAuthor: true });
    return { id: `new:${name}`, created: true };
  }
  const bio = plainText(author.bio);
  if (bio.length > PERSON_BIO_MAX_LENGTH)
    warnings.push(
      `The bio of ${name} was cut to ${PERSON_BIO_MAX_LENGTH} characters`,
    );
  const photoId =
    author.imageUrl && !run.skipImages
      ? await uploadOnce(run, author.imageUrl, toSlug(name, 60))
      : null;
  const person = await createPerson(run.ctx, {
    name,
    photoId,
    userId: null,
    translations: bio
      ? {
          [run.organization.defaultLocale]: {
            bio: bio.slice(0, PERSON_BIO_MAX_LENGTH),
          },
        }
      : {},
    roles: [
      {
        context: "devotional-author",
        visible: true,
        order: 0,
        translations: {
          [run.organization.defaultLocale]: {
            title: AUTHOR_ROLE_TITLE,
            stats: [],
          },
        },
      },
    ],
  });
  run.profiles.push({ id: person.id, name, isAuthor: true });
  return { id: person.id, created: true };
}

async function uploadOnce(
  run: ImportContext,
  url: string,
  name: string,
): Promise<string> {
  const known = run.images.get(url);
  if (known) return known;
  const id = await run.uploadImage(url, name);
  run.images.set(url, id);
  return id;
}

function imageUrlsOf(document: SanityDevotional): string[] {
  return (document.body ?? []).flatMap((block) =>
    block._type === "image" && block.url ? [block.url] : [],
  );
}

/** The full snapshot, or `null` with the reason when it cannot go live (it is then a draft). */
function buildSnapshot(input: {
  document: SanityDevotional;
  locale: string;
  day: number;
  passage: SermonPassage | null;
  authorProfileId: string | null;
  coverMediaId: string | null;
  body: ChallengeDevotionalSnapshot["translations"][string]["body"];
}): { snapshot: Record<string, unknown>; complete: boolean } {
  const {
    document,
    locale,
    day,
    passage,
    authorProfileId,
    coverMediaId,
    body,
  } = input;
  const title =
    (document.title ?? UNTITLED).trim().slice(0, DEVOTIONAL_TITLE_MAX_LENGTH) ||
    UNTITLED;
  const slug = toSlug(document.slug || title, DEVOTIONAL_SLUG_MAX_LENGTH);
  const minutes = document.readingTime ?? undefined;
  const snapshot = {
    translations: {
      [locale]: {
        title,
        ...(slug ? { slug } : {}),
        body,
        ...(document.biblicalPassage
          ? {
              excerpt: `${document.biblicalPassage.trim()}`.slice(
                0,
                DEVOTIONAL_EXCERPT_MAX_LENGTH,
              ),
            }
          : {}),
      },
    },
    day,
    ...(passage ? { passage } : {}),
    ...(authorProfileId ? { authorProfileId } : {}),
    ...(coverMediaId
      ? { cover: { mediaId: coverMediaId, alt: document.cover?.alt ?? "" } }
      : {}),
    ...(minutes && minutes >= 1 && minutes <= DEVOTIONAL_READING_MINUTES_MAX
      ? { readingMinutes: Math.round(minutes) }
      : {}),
    publishAt: new Date(
      document.publishedAt ?? document._createdAt,
    ).toISOString(),
  };
  return {
    snapshot,
    complete: challengeDevotionalSnapshot.safeParse(snapshot).success,
  };
}

async function writeDevotional(input: {
  run: ImportContext;
  document: SanityDevotional;
  editionId: string;
  snapshot: Record<string, unknown>;
  publish: boolean;
}): Promise<boolean> {
  const { run, document, editionId, snapshot, publish } = input;
  const { organization, ctx } = run;
  try {
    await withTransaction(db, async (tx: Prisma.TransactionClient) => {
      const row = await createDevotionalRow(tx, {
        organizationId: organization.id,
        editionId,
        sanityDocumentId: document._id,
      });
      const key = {
        organizationId: organization.id,
        contentType: "CHALLENGE_DEVOTIONAL",
        entityId: row.id,
      } as const;
      await createDraftRevision(tx, {
        key,
        number: await nextRevisionNumber(tx, key),
        authorId: ctx.user.id,
        snapshot: snapshot as Prisma.InputJsonObject,
      });
      if (publish) {
        await goLiveWorkingRevision(
          tx,
          {
            ctx,
            definition: EDITORIAL_TYPES["challenge-devotional"],
            entityId: row.id,
          },
          { importedFrom: "sanity" },
        );
      }
      await writeAudit(
        tx,
        auditSourceForSystem(organization.id, IMPORT_ACTOR_LABEL),
        {
          action: AUDIT_ACTIONS.challengeDevotional.imported,
          entity: { type: "challengeDevotional", id: row.id },
          after: {
            id: row.id,
            editionId,
            sanityDocumentId: document._id,
            published: publish,
          },
        },
      );
    });
    return true;
  } catch (error) {
    if (isUniqueViolation(error)) return false;
    throw error;
  }
}

async function ensureEditions(
  run: ImportContext,
  plans: readonly EditionPlan[],
  report: DevotionalImportReport,
) {
  for (const plan of plans) {
    const existing = await findEditionByYear(
      db,
      run.organization.id,
      plan.year,
    );
    if (existing) {
      run.editionIds.set(plan.year, existing.id);
      report.editionsReused.push(plan.year);
      continue;
    }
    report.editionsCreated.push(plan.year);
    if (run.dryRun) continue;
    const edition = await createEdition(run.ctx, {
      year: plan.year,
      startsOn: plan.startsOn,
      endsOn: plan.endsOn,
      readings: plan.readings,
      coverMediaId: null,
      coverAlt: null,
      badgeMediaId: null,
      reminderDefaultHour: CHALLENGE_REMINDER_DEFAULT_HOUR,
      releaseMode: "DAILY",
      releaseHour: CHALLENGE_RELEASE_DEFAULT_HOUR,
      translations: {
        [run.organization.defaultLocale]: {
          title: editionTitle(plan, run.organization.defaultLocale),
          subtitle: null,
          description: null,
          seoDescription: null,
          badgeName: null,
        },
      },
    });
    run.editionIds.set(plan.year, edition.id);
  }
}

/**
 * Imports the devotionals of the legacy Sanity project (D-61): one edition per year, the day by
 * date order, published ones live with their original date and the rest as drafts. Idempotent
 * (the Sanity id is stored); with `dryRun` it reads and plans but writes nothing.
 */
export async function runSanityDevotionalImport(
  options: RunOptions,
): Promise<DevotionalImportReport> {
  const organization = await loadOrganization(options.organizationSlug);
  const ctx = systemContext(
    organization.id,
    await findAuthorUser(organization.id),
  );
  const documents = await fetchSanityDevotionals(options);
  const passages = new Map(
    documents.map((document) => [
      document._id,
      document.biblicalPassage
        ? parseBiblicalPassage(document.biblicalPassage)
        : null,
    ]),
  );
  const { editions, days } = assignEditionsAndDays(
    documents.map((document) => ({
      id: document._id,
      date: document.publishedAt ?? document._createdAt,
      passage: passages.get(document._id) ?? null,
    })),
    organization.timezone,
  );
  const imported = new Set(
    (
      await db.challengeDevotional.findMany({
        where: {
          organizationId: organization.id,
          sanityDocumentId: { in: documents.map((d) => d._id) },
        },
        select: { sanityDocumentId: true },
      })
    ).map((row) => row.sanityDocumentId),
  );
  const run: ImportContext = {
    organization,
    ctx,
    dryRun: options.dryRun,
    skipImages: options.skipImages ?? false,
    uploadImage: options.uploadImage ?? createImageUploader(ctx, options.fetch),
    profiles: await loadProfiles(organization.id),
    editionIds: new Map(),
    images: new Map(),
  };
  const report: DevotionalImportReport = {
    editionsCreated: [],
    editionsReused: [],
    devotionals: [],
  };
  await ensureEditions(run, editions, report);

  for (const document of documents) {
    const place = days.get(document._id);
    if (!place) continue;
    const warnings: string[] = [];
    const passage = passages.get(document._id) ?? null;
    if (!passage)
      warnings.push(
        `Could not read the passage "${document.biblicalPassage ?? ""}"`,
      );
    const planned: PlannedDevotional = {
      sanityId: document._id,
      title: document.title?.trim() || UNTITLED,
      year: place.year,
      day: place.day,
      state: "draft",
      author: document.author?.name ?? "—",
      newAuthor: false,
      passage: passage
        ? formatPassageIn(passage, organization.defaultLocale)
        : null,
      images: imageUrlsOf(document).length + (document.cover?.url ? 1 : 0),
      warnings,
      skipped: imported.has(document._id),
    };
    report.devotionals.push(planned);
    if (planned.skipped) continue;

    const author = document.author
      ? await resolveAuthor(run, document.author, warnings)
      : { id: null, created: false };
    planned.newAuthor = author.created;
    if (run.dryRun) {
      planned.state =
        document.isPublished && passage && author.id ? "published" : "draft";
      continue;
    }
    const mediaIdByUrl = new Map<string, string>();
    // Without images the body drops its figures (with a warning) and there is no cover.
    for (const url of run.skipImages ? [] : imageUrlsOf(document)) {
      mediaIdByUrl.set(
        url,
        await uploadOnce(run, url, toSlug(planned.title, 60)),
      );
    }
    const coverMediaId =
      document.cover?.url && !run.skipImages
        ? await uploadOnce(run, document.cover.url, toSlug(planned.title, 60))
        : null;
    const body = portableTextToTiptap(document.body ?? [], mediaIdByUrl);
    warnings.push(...body.warnings);
    const { snapshot, complete } = buildSnapshot({
      document,
      locale: organization.defaultLocale,
      day: place.day,
      passage,
      authorProfileId: author.id,
      coverMediaId,
      body: body.doc,
    });
    const publish = Boolean(document.isPublished) && complete;
    if (document.isPublished && !complete)
      warnings.push("Imported as a draft: it is not complete");
    const editionId = run.editionIds.get(place.year) as string;
    const written = await writeDevotional({
      run,
      document,
      editionId,
      snapshot,
      publish,
    });
    planned.skipped = !written;
    planned.state = publish ? "published" : "draft";
  }
  return report;
}

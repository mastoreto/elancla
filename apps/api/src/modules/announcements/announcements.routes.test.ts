import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type AnnouncementListDto,
  type AnnouncementListItemDto,
  type AnnouncementSnapshot,
  announcementListDto,
  type CreateAnnouncementResponse,
  type EditorialStatusDto,
  grant,
  PERMISSIONS,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import { createFixtures } from "../../../test/support/fixtures";
import { getAuth } from "../../core/auth";
import { resolveOrganizationId } from "../../core/tenancy";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const RUN = crypto.randomUUID().slice(0, 8);
const UNKNOWN_ID = "01900000-0000-7000-8000-000000000000";
const MS_PER_DAY = 86_400_000;

let organizationId = "";
let editor = "";
let viewer = "";
let authorId = "";
const announcementIds: string[] = [];

beforeAll(async () => {
  organizationId = await resolveOrganizationId();
  const auth = getAuth();
  const editorEmail = await fixtures.passwordUser(
    auth,
    "announcements-editor",
    [
      grant(PERMISSIONS.announcements.view),
      grant(PERMISSIONS.announcements.create),
      grant(PERMISSIONS.announcements.edit),
      grant(PERMISSIONS.announcements.delete),
      grant(PERMISSIONS.announcements.publish),
    ],
  );
  editor = await fixtures.signIn(auth, editorEmail);
  authorId = (
    await db.user.findUniqueOrThrow({ where: { email: editorEmail } })
  ).id;
  viewer = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "announcements-viewer", [
      grant(PERMISSIONS.announcements.view),
    ]),
  );
});

afterAll(async () => {
  // The revisions go with their author in `fixtures.cleanup()`.
  await db.announcement.deleteMany({ where: { id: { in: announcementIds } } });
  await fixtures.cleanup();
});

const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { code: string }).code;

const createAnnouncement = (body: unknown, cookie = editor) =>
  call("POST", "/content/announcements", { cookie, body });

async function newAnnouncement(title = `Aviso ${RUN}`): Promise<string> {
  const res = await createAnnouncement({ title });
  expect(res.status).toBe(201);
  const { id } = (await res.json()) as CreateAnnouncementResponse;
  announcementIds.push(id);
  return id;
}

async function listAnnouncements(
  cookie = editor,
): Promise<AnnouncementListItemDto[]> {
  const res = await call("GET", "/content/announcements", { cookie });
  expect(res.status).toBe(200);
  return announcementListDto.parse((await res.json()) as AnnouncementListDto)
    .items;
}

const days = (count: number): string =>
  new Date(Date.now() + count * MS_PER_DAY).toISOString();

/** A published revision written directly, as the engine leaves it. */
async function createRevision(
  id: string,
  state: "PUBLISHED" | "PAUSED" | "IN_REVIEW",
  period: { startsInDays: number; endsInDays: number },
  number = 1,
): Promise<void> {
  await db.contentRevision.create({
    data: {
      organizationId,
      contentType: "ANNOUNCEMENT",
      entityId: id,
      number,
      state,
      snapshot: {
        startsAt: days(period.startsInDays),
        endsAt: days(period.endsInDays),
        priority: 70,
        translations: { es: { title: `Vivo ${RUN}`, body: "" } },
      },
      authorId,
      publishedAt: state === "IN_REVIEW" ? null : new Date(),
    },
  });
}

describe("creating an announcement", () => {
  test("creates the row and a preloaded draft in the default language, audited", async () => {
    const before = await db.announcement.count({ where: { organizationId } });
    const res = await createAnnouncement({ title: `  Navidad ${RUN} ` });
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as CreateAnnouncementResponse;
    announcementIds.push(id);
    expect(await db.announcement.count({ where: { organizationId } })).toBe(
      before + 1,
    );

    const revision = await db.contentRevision.findFirstOrThrow({
      where: { entityId: id, contentType: "ANNOUNCEMENT" },
    });
    expect(revision.state).toBe("DRAFT");
    const snapshot = revision.snapshot as unknown as AnnouncementSnapshot;
    expect(snapshot.translations).toEqual({
      es: { title: `Navidad ${RUN}`, body: "" },
    });
    expect(snapshot.priority).toBe(50);
    expect(Date.parse(snapshot.endsAt) - Date.parse(snapshot.startsAt)).toBe(
      30 * MS_PER_DAY,
    );

    const audit = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "announcement.created",
    });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.entityId).toBe(id);
  });

  test.each([
    ["no title", {}],
    ["an empty title", { title: "   " }],
    ["a title over 80 characters", { title: "a".repeat(81) }],
    ["an unknown field", { title: "Aviso", extra: true }],
  ])("%s is a 400 and creates nothing", async (_name, body) => {
    const before = await db.announcement.count({ where: { organizationId } });
    expect((await createAnnouncement(body)).status).toBe(400);
    expect(await db.announcement.count({ where: { organizationId } })).toBe(
      before,
    );
  });

  test("a viewer cannot create", async () => {
    expect((await createAnnouncement({ title: "x" }, viewer)).status).toBe(403);
  });

  test("the draft goes through the editorial workflow to the public list status", async () => {
    const id = await newAnnouncement(`Flujo ${RUN}`);
    const draft = await call("GET", `/editorial/announcement/${id}`, {
      cookie: editor,
    });
    expect(draft.status).toBe(200);
    const status = (await draft.json()) as EditorialStatusDto;
    expect(status.working?.state).toBe("draft");

    const saved = await call("PUT", `/editorial/announcement/${id}/draft`, {
      cookie: editor,
      body: {
        snapshot: {
          startsAt: days(-1),
          endsAt: days(5),
          priority: 80,
          translations: { es: { title: `Flujo ${RUN}`, body: "Texto" } },
        },
      },
    });
    expect(saved.status).toBe(200);
    expect(
      (await listAnnouncements()).find((item) => item.id === id),
    ).toMatchObject({ status: "draft", priority: 80 });

    const published = await call(
      "POST",
      `/editorial/announcement/${id}/publish`,
      {
        cookie: editor,
      },
    );
    expect(published.status).toBe(200);
    expect(
      (await listAnnouncements()).find((item) => item.id === id),
    ).toMatchObject({ status: "active", title: `Flujo ${RUN}` });
  });
});

describe("listing announcements", () => {
  test("says what each one is now: draft, in review, paused, scheduled, active or expired", async () => {
    const draft = await newAnnouncement(`Borrador ${RUN}`);
    const inReview = await newAnnouncement(`Revisión ${RUN}`);
    await db.contentRevision.updateMany({
      where: { entityId: inReview, contentType: "ANNOUNCEMENT" },
      data: { state: "IN_REVIEW" },
    });
    const cases = {
      paused: ["PAUSED", { startsInDays: -1, endsInDays: 5 }],
      scheduled: ["PUBLISHED", { startsInDays: 2, endsInDays: 9 }],
      active: ["PUBLISHED", { startsInDays: -1, endsInDays: 5 }],
      expired: ["PUBLISHED", { startsInDays: -9, endsInDays: -2 }],
    } as const;
    const ids: Record<string, string> = {};
    for (const [status, [state, period]] of Object.entries(cases)) {
      const row = await db.announcement.create({ data: { organizationId } });
      announcementIds.push(row.id);
      ids[status] = row.id;
      await createRevision(row.id, state, period);
    }

    const items = await listAnnouncements();
    const statusOf = (id: string) =>
      items.find((item) => item.id === id)?.status;
    expect(statusOf(draft)).toBe("draft");
    expect(statusOf(inReview)).toBe("in_review");
    for (const status of Object.keys(cases)) {
      expect(statusOf(ids[status] as string)).toBe(status);
    }
  });

  test("shows the title, period and priority of the working revision over the live one", async () => {
    const row = await db.announcement.create({ data: { organizationId } });
    announcementIds.push(row.id);
    await createRevision(row.id, "PUBLISHED", {
      startsInDays: -1,
      endsInDays: 5,
    });
    await db.contentRevision.create({
      data: {
        organizationId,
        contentType: "ANNOUNCEMENT",
        entityId: row.id,
        number: 2,
        state: "DRAFT",
        snapshot: {
          startsAt: days(10),
          endsAt: days(20),
          priority: 5,
          translations: { es: { title: `Cambio ${RUN}`, body: "" } },
        },
        authorId,
      },
    });
    const item = (await listAnnouncements()).find(({ id }) => id === row.id);
    expect(item).toMatchObject({
      // The status is what the public sees: the live revision.
      status: "active",
      title: `Cambio ${RUN}`,
      priority: 5,
    });
    expect(item?.live?.state).toBe("published");
    expect(item?.working?.state).toBe("draft");
  });

  test("a row with no revision is a draft with no content", async () => {
    const row = await db.announcement.create({ data: { organizationId } });
    announcementIds.push(row.id);
    expect(
      (await listAnnouncements()).find(({ id }) => id === row.id),
    ).toMatchObject({
      status: "draft",
      title: null,
      startsAt: null,
      priority: null,
    });
  });

  test("a viewer can list", async () => {
    expect((await listAnnouncements(viewer)).length).toBeGreaterThan(0);
  });
});

describe("deleting an announcement", () => {
  const deleteAnnouncement = (id: string, cookie = editor) =>
    call("DELETE", `/content/announcements/${id}`, { cookie });

  test("one that was never published goes, its draft is retired, audited", async () => {
    const id = await newAnnouncement(`Borrar ${RUN}`);
    const res = await deleteAnnouncement(id);
    expect(res.status).toBe(204);
    expect(await db.announcement.findUnique({ where: { id } })).toBeNull();
    const revision = await db.contentRevision.findFirstOrThrow({
      where: { entityId: id, contentType: "ANNOUNCEMENT" },
    });
    expect(revision.state).toBe("SUPERSEDED");
    const audit = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "announcement.deleted",
    });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.entityId).toBe(id);
  });

  test("a published or paused one is refused (409 announcement_live)", async () => {
    for (const state of ["PUBLISHED", "PAUSED"] as const) {
      const row = await db.announcement.create({ data: { organizationId } });
      announcementIds.push(row.id);
      await createRevision(row.id, state, { startsInDays: -1, endsInDays: 5 });
      const res = await deleteAnnouncement(row.id);
      expect(res.status).toBe(409);
      expect(await codeOf(res)).toBe("announcement_live");
      expect(await db.announcement.count({ where: { id: row.id } })).toBe(1);
    }
  });

  test("an unknown id is a 404 and a viewer cannot delete", async () => {
    expect((await deleteAnnouncement(UNKNOWN_ID)).status).toBe(404);
    const id = await newAnnouncement(`Intocable ${RUN}`);
    expect((await deleteAnnouncement(id, viewer)).status).toBe(403);
    expect(await db.announcement.count({ where: { id } })).toBe(1);
  });
});

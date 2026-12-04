import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type AnnouncementSnapshot,
  type EditorialStatusDto,
  grant,
  PERMISSIONS,
} from "@ancla/contracts";
import { db, type MediaPurpose } from "@ancla/db";
import { createApiCaller } from "../../../../../../test/support/apiCaller";
import { createFixtures } from "../../../../../../test/support/fixtures";
import { getAuth } from "../../../../../core/auth";
import { resolveOrganizationId } from "../../../../../core/tenancy";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const RUN = crypto.randomUUID().slice(0, 8);
const MS_PER_DAY = 86_400_000;

let organizationId = "";
let cookie = "";
const announcementIds: string[] = [];
const mediaIds: string[] = [];

beforeAll(async () => {
  organizationId = await resolveOrganizationId();
  const auth = getAuth();
  const email = await fixtures.passwordUser(auth, "announcement-golive", [
    grant(PERMISSIONS.announcements.view),
    grant(PERMISSIONS.announcements.create),
    grant(PERMISSIONS.announcements.edit),
    grant(PERMISSIONS.announcements.publish),
  ]);
  cookie = await fixtures.signIn(auth, email);
});

afterAll(async () => {
  // The revisions go with their author in `fixtures.cleanup()`.
  await db.announcement.deleteMany({ where: { id: { in: announcementIds } } });
  await db.mediaFile.deleteMany({ where: { id: { in: mediaIds } } });
  await fixtures.cleanup();
});

const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { code: string }).code;

async function createMedia(purpose: MediaPurpose): Promise<string> {
  const id = crypto.randomUUID();
  const file = await db.mediaFile.create({
    data: {
      id,
      organizationId,
      purpose,
      status: "ready",
      key: `${organizationId}/${id}`,
      contentType: "image/png",
      size: 100,
      originalName: "file",
    },
  });
  mediaIds.push(file.id);
  return file.id;
}

const days = (count: number): string =>
  new Date(Date.now() + count * MS_PER_DAY).toISOString();

const snapshotFor = (
  overrides: Partial<AnnouncementSnapshot> = {},
): Record<string, unknown> => ({
  startsAt: days(-1),
  endsAt: days(5),
  translations: { es: { title: `Aviso ${RUN}`, body: "Texto" } },
  ...overrides,
});

const saveDraft = (id: string, snapshot: Record<string, unknown>) =>
  call("PUT", `/editorial/announcement/${id}/draft`, {
    cookie,
    body: { snapshot },
  });

const publish = (id: string) =>
  call("POST", `/editorial/announcement/${id}/publish`, { cookie });

async function draftOf(
  overrides: Partial<AnnouncementSnapshot> = {},
): Promise<string> {
  const row = await db.announcement.create({ data: { organizationId } });
  announcementIds.push(row.id);
  expect((await saveDraft(row.id, snapshotFor(overrides))).status).toBe(200);
  return row.id;
}

describe("announcement editorial type", () => {
  test("an announcement goes live and fixes firstLiveAt once", async () => {
    const id = await draftOf();
    const res = await publish(id);
    expect(res.status).toBe(200);
    expect(((await res.json()) as EditorialStatusDto).live).not.toBeNull();
    const first = await db.announcement.findUniqueOrThrow({ where: { id } });
    expect(first.firstLiveAt).not.toBeNull();

    await saveDraft(id, snapshotFor({ priority: 90 }));
    expect((await publish(id)).status).toBe(200);
    const second = await db.announcement.findUniqueOrThrow({ where: { id } });
    expect(second.firstLiveAt).toEqual(first.firstLiveAt);
  });

  test("an id that matches no announcement is a 404", async () => {
    const res = await saveDraft(
      "01900000-0000-7000-8000-000000000000",
      snapshotFor(),
    );
    expect(res.status).toBe(404);
  });

  test("an announcement whose period already ended may go live (it is just not served)", async () => {
    const id = await draftOf({ startsAt: days(-9), endsAt: days(-2) });
    expect((await publish(id)).status).toBe(200);
  });

  test("the image must be a finished content image of the organization (400 invalid_media)", async () => {
    const image = await createMedia("contentImage");
    const private_ = await createMedia("voucherDocument");

    expect((await publish(await draftOf({ imageMediaId: image }))).status).toBe(
      200,
    );
    const res = await publish(await draftOf({ imageMediaId: private_ }));
    expect(res.status).toBe(400);
    expect(await codeOf(res)).toBe("invalid_media");
  });

  test("a snapshot that does not fit the contract cannot be saved (400)", async () => {
    const id = await draftOf();
    const res = await saveDraft(
      id,
      snapshotFor({ linkUrl: "http://insecure.example" }),
    );
    expect(res.status).toBe(400);
  });

  test("the default language is required (400)", async () => {
    const id = await draftOf();
    const res = await saveDraft(
      id,
      snapshotFor({
        translations: { en: { title: "Only English", body: "" } },
      }),
    );
    expect(res.status).toBe(400);
  });
});

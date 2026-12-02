import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type EditorialStatusDto,
  grant,
  PERMISSIONS,
  type PodcastEpisodeSnapshot,
} from "@ancla/contracts";
import { db, type MediaPurpose } from "@ancla/db";
import { createApiCaller } from "../../../../../../test/support/apiCaller";
import { createFixtures } from "../../../../../../test/support/fixtures";
import { getAuth } from "../../../../../core/auth";
import { resolveOrganizationId } from "../../../../../core/tenancy";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const RUN = crypto.randomUUID().slice(0, 8);

let organizationId = "";
let cookie = "";
let showId = "";
let foreignShowId = "";
let deletedShowId = "";
const episodeIds: string[] = [];
const showIds: string[] = [];
const mediaIds: string[] = [];

const show = (organization: string, deletedAt: Date | null = null) =>
  db.podcastShow.create({
    data: {
      organizationId: organization,
      deletedAt,
      translations: {
        create: { locale: "es", name: `Programa ${RUN}`, slug: `p-${RUN}` },
      },
    },
  });

beforeAll(async () => {
  organizationId = await resolveOrganizationId();
  const auth = getAuth();
  const email = await fixtures.passwordUser(auth, "podcast-golive", [
    grant(PERMISSIONS.podcasts.view),
    grant(PERMISSIONS.podcasts.create),
    grant(PERMISSIONS.podcasts.edit),
    grant(PERMISSIONS.podcasts.publish),
  ]);
  cookie = await fixtures.signIn(auth, email);

  showId = (await show(organizationId)).id;
  deletedShowId = (await show(organizationId, new Date())).id;
  const foreign = await fixtures.createOrganization("podcast-golive");
  foreignShowId = (await show(foreign.id)).id;
  showIds.push(showId, deletedShowId, foreignShowId);
});

afterAll(async () => {
  // The revisions go with their author in `fixtures.cleanup()`.
  await db.podcastEpisode.deleteMany({ where: { id: { in: episodeIds } } });
  await db.podcastShow.deleteMany({ where: { id: { in: showIds } } });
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

async function newEpisode(inShow = showId): Promise<string> {
  const episode = await db.podcastEpisode.create({
    data: { organizationId, showId: inShow },
  });
  episodeIds.push(episode.id);
  return episode.id;
}

const snapshotFor = (
  overrides: Partial<PodcastEpisodeSnapshot> = {},
): Record<string, unknown> => ({
  translations: { es: { title: `Episodio ${RUN}` } },
  publishedOn: "2026-03-01",
  ...overrides,
});

const saveDraft = (id: string, snapshot: Record<string, unknown>) =>
  call("PUT", `/editorial/podcast-episode/${id}/draft`, {
    cookie,
    body: { snapshot },
  });

const publish = (id: string) =>
  call("POST", `/editorial/podcast-episode/${id}/publish`, { cookie });

async function draftOf(
  inShow: string,
  overrides: Partial<PodcastEpisodeSnapshot> = {},
): Promise<string> {
  const id = await newEpisode(inShow);
  expect((await saveDraft(id, snapshotFor(overrides))).status).toBe(200);
  return id;
}

describe("podcast episode editorial type", () => {
  test("an episode of a show of the organization goes live and fixes firstLiveAt once", async () => {
    const id = await draftOf(showId);
    const res = await publish(id);
    expect(res.status).toBe(200);
    expect(((await res.json()) as EditorialStatusDto).live).not.toBeNull();
    const first = await db.podcastEpisode.findUniqueOrThrow({ where: { id } });
    expect(first.firstLiveAt).not.toBeNull();

    await saveDraft(id, snapshotFor({ season: 2 }));
    expect((await publish(id)).status).toBe(200);
    const second = await db.podcastEpisode.findUniqueOrThrow({ where: { id } });
    expect(second.firstLiveAt).toEqual(first.firstLiveAt);
  });

  test("an id that matches no episode is a 404", async () => {
    const res = await saveDraft(
      "01900000-0000-7000-8000-000000000000",
      snapshotFor(),
    );
    expect(res.status).toBe(404);
  });

  test("an episode of a deleted show is a 400 invalid_show and does not go live", async () => {
    const id = await draftOf(deletedShowId);
    const res = await publish(id);
    expect(res.status).toBe(400);
    expect(await codeOf(res)).toBe("invalid_show");
    const row = await db.podcastEpisode.findUniqueOrThrow({ where: { id } });
    expect(row.firstLiveAt).toBeNull();
  });

  test("an episode of the show of another organization is a 400 invalid_show", async () => {
    const id = await draftOf(foreignShowId);
    const res = await publish(id);
    expect(res.status).toBe(400);
    expect(await codeOf(res)).toBe("invalid_show");
  });

  test("the cover must be a finished content image of the organization (400 invalid_media)", async () => {
    const image = await createMedia("contentImage");
    const private_ = await createMedia("voucherDocument");

    expect(
      (await publish(await draftOf(showId, { coverMediaId: image }))).status,
    ).toBe(200);
    const res = await publish(
      await draftOf(showId, { coverMediaId: private_ }),
    );
    expect(res.status).toBe(400);
    expect(await codeOf(res)).toBe("invalid_media");
  });
});

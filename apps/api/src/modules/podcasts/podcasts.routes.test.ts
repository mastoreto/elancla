import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type CreateEpisodeResponse,
  grant,
  PERMISSIONS,
  type PodcastEpisodeListDto,
  type PodcastEpisodeSnapshot,
  type PodcastShowDto,
  type PodcastShowListDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import { createFixtures } from "../../../test/support/fixtures";
import { releaseRecordedVideo } from "../../../test/support/releaseRecordedVideo";
import { getAuth } from "../../core/auth";
import {
  createYoutubePlatform,
  MAX_VIDEOS_PER_BATCH,
  setVideoPlatformForTests,
} from "../../core/platforms";
import {
  createRecordedYoutubeFetch,
  RECORDED_YOUTUBE_API_KEY,
} from "../../core/platforms/recordedYoutubeFetch";
import recordedVideosBatch from "../../core/platforms/recordedYoutubeFetch/fixtures/videos-batch.json";
import { VIDEO_PLATFORM_CONTRACT_IDS as IDS } from "../../core/platforms/videoPlatformContract";
import { getStorageEnv } from "../../core/storage";
import { resolveOrganizationId } from "../../core/tenancy";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const RUN = crypto.randomUUID().slice(0, 8);
const UNKNOWN_ID = "01900000-0000-7000-8000-000000000000";
const VIDEO_URL = `https://www.youtube.com/watch?v=${IDS.publicVideoId}`;
const RECORDED_VIDEO_IDS = [IDS.publicVideoId, IDS.secondVideoId];

let organizationId = "";
let editor = "";
let viewer = "";
let editorEmail = "";
let hostId = "";
let notHostId = "";
let showId = "";
const profileIds: string[] = [];
const showIds: string[] = [];
const episodeIds: string[] = [];

beforeAll(async () => {
  organizationId = await resolveOrganizationId();
  for (const videoId of RECORDED_VIDEO_IDS) {
    await releaseRecordedVideo(organizationId, videoId);
  }
  const auth = getAuth();
  editorEmail = await fixtures.passwordUser(auth, "podcasts-editor", [
    grant(PERMISSIONS.podcasts.view),
    grant(PERMISSIONS.podcasts.create),
    grant(PERMISSIONS.podcasts.edit),
    grant(PERMISSIONS.podcasts.delete),
    grant(PERMISSIONS.podcasts.publish),
  ]);
  editor = await fixtures.signIn(auth, editorEmail);
  viewer = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "podcasts-viewer", [
      grant(PERMISSIONS.podcasts.view),
    ]),
  );

  const host = await db.personProfile.create({
    data: {
      organizationId,
      name: `Host ${RUN}`,
      roles: { create: { context: "PODCAST_HOST" } },
    },
  });
  const notHost = await db.personProfile.create({
    data: {
      organizationId,
      name: `Not host ${RUN}`,
      roles: { create: { context: "BLOG_AUTHOR" } },
    },
  });
  hostId = host.id;
  notHostId = notHost.id;
  profileIds.push(host.id, notHost.id);

  setVideoPlatformForTests(
    createYoutubePlatform({
      apiKey: RECORDED_YOUTUBE_API_KEY,
      fetch: createRecordedYoutubeFetch(),
    }),
  );
});

afterAll(async () => {
  setVideoPlatformForTests(undefined);
  await db.platformLink.deleteMany({
    where: { organizationId, entityId: { in: episodeIds } },
  });
  await db.podcastEpisode.deleteMany({ where: { id: { in: episodeIds } } });
  await db.podcastShow.deleteMany({ where: { id: { in: showIds } } });
  await db.personProfile.deleteMany({ where: { id: { in: profileIds } } });
  await fixtures.cleanup();
});

const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { code: string }).code;

const showBody = (name: string, overrides: Record<string, unknown> = {}) => ({
  translations: {
    es: {
      name: `${name} ${RUN}`,
      slug: `${name.toLowerCase()}-${RUN}`,
      description: null,
    },
  },
  hostIds: [hostId],
  ...overrides,
});

const createShow = (body: Record<string, unknown>, cookie = editor) =>
  call("POST", "/content/podcasts/shows", { cookie, body });

async function newShow(name: string): Promise<PodcastShowDto> {
  const res = await createShow(showBody(name));
  expect(res.status).toBe(201);
  const show = (await res.json()) as PodcastShowDto;
  showIds.push(show.id);
  return show;
}

const createEpisode = (body: Record<string, unknown>, cookie = editor) =>
  call("POST", "/content/podcasts/episodes", { cookie, body });

async function newEpisode(
  body: Record<string, unknown>,
): Promise<CreateEpisodeResponse> {
  const res = await createEpisode(body);
  expect(res.status).toBe(201);
  const created = (await res.json()) as CreateEpisodeResponse;
  episodeIds.push(created.id);
  return created;
}

const putLinks = (id: string, links: unknown[], cookie = editor) =>
  call("PUT", `/content/podcasts/episodes/${id}/links`, {
    cookie,
    body: { links },
  });

async function listEpisodes(): Promise<PodcastEpisodeListDto["items"]> {
  const res = await call("GET", "/content/podcasts/episodes", {
    cookie: editor,
  });
  expect(res.status).toBe(200);
  return ((await res.json()) as PodcastEpisodeListDto).items;
}

/** What exists for the organization: a failed creation must leave all of it as it was. */
async function countRows() {
  const where = { organizationId };
  return {
    episodes: await db.podcastEpisode.count({ where }),
    links: await db.platformLink.count({ where }),
    revisions: await db.contentRevision.count({
      where: { ...where, contentType: "PODCAST_EPISODE" },
    }),
  };
}

describe("podcast shows", () => {
  test("creates a show with its translations and a host, audited", async () => {
    const res = await createShow(showBody("Create"));
    expect(res.status).toBe(201);
    const show = (await res.json()) as PodcastShowDto;
    showIds.push(show.id);
    expect(show).toMatchObject({
      version: 1,
      order: 0,
      cover: null,
      episodeCount: 0,
      hosts: [{ id: hostId, name: `Host ${RUN}` }],
    });
    const audit = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "podcastShow.created",
    });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.entityId).toBe(show.id);

    const list = (await (
      await call("GET", "/content/podcasts/shows", { cookie: viewer })
    ).json()) as PodcastShowListDto;
    expect(list.items.some((item) => item.id === show.id)).toBe(true);
  });

  test("a host without the podcast host role is a 400 invalid_host and creates nothing", async () => {
    const before = await db.podcastShow.count({ where: { organizationId } });
    const res = await createShow(
      showBody("Badhost", { hostIds: [hostId, notHostId] }),
    );
    expect(res.status).toBe(400);
    expect(await codeOf(res)).toBe("invalid_host");
    const unknown = await createShow(
      showBody("Ghosthost", { hostIds: [UNKNOWN_ID] }),
    );
    expect(unknown.status).toBe(400);
    expect(await codeOf(unknown)).toBe("invalid_host");
    expect(await db.podcastShow.count({ where: { organizationId } })).toBe(
      before,
    );
  });

  test("the default language is required and a slug in use is a 409 slug_taken", async () => {
    const english = await createShow({
      translations: { en: { name: "x", slug: `x-${RUN}`, description: null } },
    });
    expect(english.status).toBe(400);

    const first = await newShow("Taken");
    expect(first.translations.es?.slug).toBe(`taken-${RUN}`);
    const again = await createShow(showBody("Taken"));
    expect(again.status).toBe(409);
    expect(await codeOf(again)).toBe("slug_taken");
  });

  test("an update replaces the hosts and bumps the version; a stale one is a 409", async () => {
    const show = await newShow("Update");
    const res = await call("PATCH", `/content/podcasts/shows/${show.id}`, {
      cookie: editor,
      body: { ...showBody("Update", { hostIds: [] }), version: show.version },
    });
    expect(res.status).toBe(200);
    const updated = (await res.json()) as PodcastShowDto;
    expect(updated).toMatchObject({ version: 2, hosts: [] });
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "podcastShow.updated",
      }),
    ).toHaveLength(1);

    const stale = await call("PATCH", `/content/podcasts/shows/${show.id}`, {
      cookie: editor,
      body: { ...showBody("Update"), version: show.version },
    });
    expect(stale.status).toBe(409);
    expect(await codeOf(stale)).toBe("stale_version");

    const badHost = await call("PATCH", `/content/podcasts/shows/${show.id}`, {
      cookie: editor,
      body: {
        ...showBody("Update", { hostIds: [notHostId] }),
        version: updated.version,
      },
    });
    expect(badHost.status).toBe(400);
    expect(await codeOf(badHost)).toBe("invalid_host");
  });

  test("a show with episodes cannot be deleted (409 show_in_use); one without goes away logically", async () => {
    const used = await newShow("Used");
    await newEpisode({ showId: used.id });
    const refused = await call("DELETE", `/content/podcasts/shows/${used.id}`, {
      cookie: editor,
    });
    expect(refused.status).toBe(409);
    expect(await codeOf(refused)).toBe("show_in_use");
    expect(
      (await db.podcastShow.findUniqueOrThrow({ where: { id: used.id } }))
        .deletedAt,
    ).toBeNull();

    const free = await newShow("Free");
    const res = await call("DELETE", `/content/podcasts/shows/${free.id}`, {
      cookie: editor,
    });
    expect(res.status).toBe(204);
    expect(
      (await db.podcastShow.findUniqueOrThrow({ where: { id: free.id } }))
        .deletedAt,
    ).not.toBeNull();
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "podcastShow.deleted",
      }),
    ).toHaveLength(1);
    const list = (await (
      await call("GET", "/content/podcasts/shows", { cookie: editor })
    ).json()) as PodcastShowListDto;
    expect(list.items.some((item) => item.id === free.id)).toBe(false);

    // A deleted show frees its slug and is a 404 afterwards.
    expect((await createShow(showBody("Free"))).status).toBe(201);
    const gone = await call("DELETE", `/content/podcasts/shows/${free.id}`, {
      cookie: editor,
    });
    expect(gone.status).toBe(404);
  });

  test("a viewer reads the shows but cannot change them", async () => {
    expect((await createShow(showBody("Nope"), viewer)).status).toBe(403);
  });
});

describe("creating an episode", () => {
  beforeAll(async () => {
    showId = (await newShow("Episodes")).id;
  });

  test("a bad, private or missing video creates nothing: no episode, link or revision", async () => {
    const before = await countRows();
    for (const [video, status, code] of [
      ["not a video", 422, "invalid_video_id"],
      [IDS.privateVideoId, 422, "video_private"],
      [IDS.missingVideoId, 404, "video_not_found"],
    ] as const) {
      const res = await createEpisode({ showId, video });
      expect(res.status).toBe(status);
      expect(await codeOf(res)).toBe(code);
    }
    expect(await countRows()).toEqual(before);
  });

  test("a show that does not exist is a 400 invalid_show and creates nothing", async () => {
    const before = await countRows();
    for (const body of [
      { showId: UNKNOWN_ID },
      { showId: UNKNOWN_ID, video: IDS.publicVideoId },
    ]) {
      const res = await createEpisode(body);
      expect(res.status).toBe(400);
      expect(await codeOf(res)).toBe("invalid_show");
    }
    expect(await countRows()).toEqual(before);
  });

  test("a valid video creates the episode, its YouTube link and a preloaded draft in one go", async () => {
    const before = await countRows();
    const res = await createEpisode({ showId, video: VIDEO_URL });
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as CreateEpisodeResponse;
    episodeIds.push(id);
    expect(await countRows()).toEqual({
      episodes: before.episodes + 1,
      links: before.links + 1,
      revisions: before.revisions + 1,
    });

    const link = await db.platformLink.findFirstOrThrow({
      where: { organizationId, entityType: "PODCAST_EPISODE", entityId: id },
    });
    expect(link).toMatchObject({
      platform: "YOUTUBE",
      externalId: IDS.publicVideoId,
      url: VIDEO_URL,
      durationSeconds: 3723,
      viewCount: 1523,
    });
    const revision = await db.contentRevision.findFirstOrThrow({
      where: { entityId: id, contentType: "PODCAST_EPISODE" },
    });
    expect(revision.state).toBe("DRAFT");
    expect(
      revision.snapshot as unknown as PodcastEpisodeSnapshot,
    ).toMatchObject({
      translations: {
        es: {
          title: "La fe que permanece | Serie Firmes en la tormenta",
          description: expect.stringContaining("Hebreos 11"),
        },
      },
      publishedOn: "2026-11-15",
    });
    const audit = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "podcastEpisode.created",
    });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.entityId).toBe(id);
  });

  test("a video that is already linked is a 409 video_already_linked and creates nothing", async () => {
    const before = await countRows();
    const res = await createEpisode({ showId, video: IDS.publicVideoId });
    expect(res.status).toBe(409);
    expect(await codeOf(res)).toBe("video_already_linked");
    expect(await countRows()).toEqual(before);
  });

  test("without a video the episode has no YouTube link and no revision yet", async () => {
    const before = await countRows();
    const { id } = await newEpisode({ showId });
    expect(await countRows()).toEqual({
      ...before,
      episodes: before.episodes + 1,
    });
    const item = (await listEpisodes()).find(
      (candidate) => candidate.id === id,
    );
    expect(item).toMatchObject({
      title: null,
      publishedOn: null,
      live: null,
      working: null,
      links: [],
      show: { id: showId, name: `Episodes ${RUN}` },
    });
  });

  test("the list shows the episode with its working draft and the YouTube data with views", async () => {
    const item = (await listEpisodes()).find((candidate) =>
      candidate.links.some((link) => link.externalId === IDS.publicVideoId),
    );
    expect(item).toMatchObject({
      title: "La fe que permanece | Serie Firmes en la tormenta",
      publishedOn: "2026-11-15",
      live: null,
      working: { state: "draft" },
      links: [{ platform: "youtube", viewCount: 1523, durationSeconds: 3723 }],
    });
  });

  test("whoever cannot create episodes is refused", async () => {
    expect((await createEpisode({ showId }, viewer)).status).toBe(403);
  });
});

describe("the manual links of an episode", () => {
  const spotify = "https://open.spotify.com/episode/4rOoJ6Egrf8K2IrywzwOMk";
  const apple = "https://podcasts.apple.com/ar/podcast/x/id1?i=1000700";
  let episodeId = "";
  let otherEpisodeId = "";

  beforeAll(async () => {
    episodeId = (await newEpisode({ showId })).id;
    otherEpisodeId = (await newEpisode({ showId })).id;
  });

  const linksOf = async (id: string) =>
    (await listEpisodes()).find((item) => item.id === id)?.links ?? [];

  test("saves Spotify and Apple links, derives their id and audits the change", async () => {
    const res = await putLinks(episodeId, [
      { platform: "spotify", url: spotify },
      { platform: "apple_podcasts", url: apple },
    ]);
    expect(res.status).toBe(204);
    const links = await linksOf(episodeId);
    expect(links.map(({ platform, url }) => ({ platform, url }))).toEqual([
      { platform: "spotify", url: spotify },
      { platform: "apple_podcasts", url: apple },
    ]);
    expect(links.map(({ externalId }) => externalId)).toEqual([
      "4rOoJ6Egrf8K2IrywzwOMk",
      "1000700",
    ]);
    const audit = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "podcastEpisode.linksUpdated",
    });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.entityId).toBe(episodeId);
  });

  test("a link whose host is not the platform's own, or not https, is a 400", async () => {
    const before = await linksOf(episodeId);
    for (const link of [
      { platform: "spotify", url: "https://evil.example/episode/abc" },
      {
        platform: "spotify",
        url: "https://podcasts.apple.com/ar/podcast/x/id1",
      },
      {
        platform: "apple_podcasts",
        url: "http://podcasts.apple.com/ar/podcast/x/id1",
      },
      { platform: "spotify", url: "not a url" },
      { platform: "youtube", url: VIDEO_URL },
    ]) {
      expect((await putLinks(episodeId, [link])).status).toBe(400);
    }
    expect(await linksOf(episodeId)).toEqual(before);
  });

  test("a link that names no episode is a 400, and a link another episode holds is a 409", async () => {
    expect(
      (
        await putLinks(episodeId, [
          { platform: "spotify", url: "https://open.spotify.com/" },
        ])
      ).status,
    ).toBe(400);

    const taken = await putLinks(otherEpisodeId, [
      { platform: "spotify", url: spotify },
    ]);
    expect(taken.status).toBe(409);
    expect(await codeOf(taken)).toBe("link_already_used");
    expect(await linksOf(otherEpisodeId)).toEqual([]);
  });

  test("the list replaces the manual links, keeps the YouTube one and an empty list removes them", async () => {
    // The recorded single lookup does not know the second video: it is linked by hand.
    const withVideo = await newEpisode({ showId });
    await db.platformLink.create({
      data: {
        organizationId,
        entityType: "PODCAST_EPISODE",
        entityId: withVideo.id,
        platform: "YOUTUBE",
        externalId: IDS.secondVideoId,
        url: `https://www.youtube.com/watch?v=${IDS.secondVideoId}`,
        viewCount: 5,
      },
    });
    expect(
      (
        await putLinks(withVideo.id, [
          { platform: "spotify", url: spotify.replace("4rOo", "9zzz") },
        ])
      ).status,
    ).toBe(204);
    expect(
      (await linksOf(withVideo.id)).map(({ platform }) => platform),
    ).toEqual(["youtube", "spotify"]);
    expect((await putLinks(withVideo.id, [])).status).toBe(204);
    expect(
      (await linksOf(withVideo.id)).map(({ platform }) => platform),
    ).toEqual(["youtube"]);
  });

  test("an unknown episode is a 404 and a viewer cannot change links", async () => {
    expect((await putLinks(UNKNOWN_ID, [])).status).toBe(404);
    expect((await putLinks(episodeId, [], viewer)).status).toBe(403);
  });
});

describe("deleting an episode", () => {
  const deleteEpisode = (id: string, cookie = editor) =>
    call("DELETE", `/content/podcasts/episodes/${id}`, { cookie });

  test("an episode that was never published goes with its links, and its video is free again", async () => {
    const free = (await listEpisodes()).find((item) =>
      item.links.some((link) => link.externalId === IDS.publicVideoId),
    );
    const episodeId = free?.id ?? "";
    expect(episodeId).not.toBe("");
    const res = await deleteEpisode(episodeId);
    expect(res.status).toBe(204);

    expect(
      await db.podcastEpisode.findUnique({ where: { id: episodeId } }),
    ).toBeNull();
    expect(
      await db.platformLink.count({ where: { entityId: episodeId } }),
    ).toBe(0);
    const revision = await db.contentRevision.findFirstOrThrow({
      where: { entityId: episodeId, contentType: "PODCAST_EPISODE" },
    });
    expect(revision.state).toBe("SUPERSEDED");
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "podcastEpisode.deleted",
      }),
    ).toHaveLength(1);

    // The video can be linked to a new episode.
    await newEpisode({ showId, video: IDS.publicVideoId });
  });

  test("a published or paused episode is refused (409 episode_live)", async () => {
    for (const state of ["PUBLISHED", "PAUSED"] as const) {
      const { id } = await newEpisode({ showId });
      const author = await db.user.findUniqueOrThrow({
        where: { email: editorEmail },
      });
      await db.contentRevision.create({
        data: {
          organizationId,
          contentType: "PODCAST_EPISODE",
          entityId: id,
          number: 1,
          state,
          snapshot: {
            translations: { es: { title: `Vivo ${RUN}` } },
            publishedOn: "2026-01-01",
            guests: [],
          },
          authorId: author.id,
          publishedAt: new Date(),
        },
      });
      const res = await deleteEpisode(id);
      expect(res.status).toBe(409);
      expect(await codeOf(res)).toBe("episode_live");
      expect(await db.podcastEpisode.count({ where: { id } })).toBe(1);
    }
  });

  test("an unknown episode is a 404 and a viewer cannot delete", async () => {
    expect((await deleteEpisode(UNKNOWN_ID)).status).toBe(404);
    expect((await deleteEpisode(UNKNOWN_ID, viewer)).status).toBe(403);
  });
});

describe("the daily refresh covers podcast episodes", () => {
  test("rewrites the YouTube data of an episode link and leaves its manual links alone", async () => {
    // Linked by the links tests above.
    const id =
      (await listEpisodes()).find((item) =>
        item.links.some((link) => link.externalId === IDS.secondVideoId),
      )?.id ?? "";
    expect(id).not.toBe("");
    await putLinks(id, [
      {
        platform: "spotify",
        url: "https://open.spotify.com/episode/refreshcheck",
      },
    ]);
    await db.platformLink.updateMany({
      where: { entityId: id, platform: "YOUTUBE" },
      data: { viewCount: 1, durationSeconds: null },
    });

    const batchBody: { items: { id: string }[] } = recordedVideosBatch;
    const requested: string[][] = [];
    const batchFetch = async (input: string): Promise<Response> => {
      const ids = new URL(input).searchParams.get("id")?.split(",") ?? [];
      requested.push(ids);
      return Response.json({
        ...batchBody,
        items: batchBody.items.filter((item) => ids.includes(item.id)),
      });
    };
    setVideoPlatformForTests(
      createYoutubePlatform({
        apiKey: RECORDED_YOUTUBE_API_KEY,
        fetch: batchFetch,
      }),
    );

    const res = await call("GET", "/internal/platforms/refresh", {
      headers: { Authorization: `Bearer ${getStorageEnv().CRON_SECRET}` },
    });
    expect(res.status).toBe(200);
    for (const ids of requested) {
      expect(ids.length).toBeLessThanOrEqual(MAX_VIDEOS_PER_BATCH);
    }
    const links = await db.platformLink.findMany({ where: { entityId: id } });
    const youtube = links.find((link) => link.platform === "YOUTUBE");
    expect(youtube).toMatchObject({ viewCount: 980 });
    expect(youtube?.durationSeconds).not.toBeNull();
    expect(youtube?.fetchedAt).not.toBeNull();
    const spotifyLink = links.find((link) => link.platform === "SPOTIFY");
    expect(spotifyLink).toMatchObject({
      externalId: "refreshcheck",
      viewCount: null,
      fetchedAt: null,
    });
  });
});

import { VIDEO_PLATFORM_CONTRACT_IDS as IDS } from "../videoPlatformContractIds";
import channelPlaylistsPage1 from "./fixtures/channel-playlists-page-1.json";
import channelPlaylistsPage2 from "./fixtures/channel-playlists-page-2.json";
import playlist from "./fixtures/playlist.json";
import playlistItemsHebreos from "./fixtures/playlist-items-hebreos.json";
import playlistItemsNavidad from "./fixtures/playlist-items-navidad.json";
import playlistItemsPage1 from "./fixtures/playlist-items-page-1.json";
import playlistItemsPage2 from "./fixtures/playlist-items-page-2.json";
import playlistMissing from "./fixtures/playlist-missing.json";
import uploads from "./fixtures/uploads.json";
import uploadsLiveChannel from "./fixtures/uploads-live-channel.json";
import videosBatch from "./fixtures/videos-batch.json";
import videosLiveCheck from "./fixtures/videos-live-check.json";
import videosMissing from "./fixtures/videos-missing.json";
import videosOfflineCheck from "./fixtures/videos-offline-check.json";
import videosOlderUpload from "./fixtures/videos-older-upload.json";
import videosPlaylistBatch from "./fixtures/videos-playlist-batch.json";
import videosPrivate from "./fixtures/videos-private.json";
import videosPublic from "./fixtures/videos-public.json";

export const RECORDED_YOUTUBE_API_KEY = "test-youtube-api-key";

const OLDER_UPLOAD_ID = "Ab3dEf5GhIj";
const uploadsOf = (channelId: string) => `UU${channelId.slice(2)}`;

/** `endpoint?param=value` of each request the adapter makes -> the response recorded for it. */
// Static JSON imports (not `Bun.file`) so the bundle of `next build` carries the fixtures.
const RECORDED_RESPONSES: Record<string, unknown> = {
  [`videos?id=${IDS.publicVideoId}`]: videosPublic,
  [`videos?id=${IDS.privateVideoId}`]: videosPrivate,
  // The older upload looked up on its own: the e2e suites load it so they do not compete for the
  // public video, which only one sermon or episode can link.
  [`videos?id=${OLDER_UPLOAD_ID}`]: videosOlderUpload,
  [`videos?id=${IDS.missingVideoId}`]: videosMissing,
  [`videos?id=${[IDS.secondVideoId, IDS.missingVideoId, IDS.publicVideoId, IDS.privateVideoId].join(",")}`]:
    videosBatch,
  // Live check on the channel on air / on the channel with nothing on air.
  [`videos?id=${["Lv3aZ8qWx1C", IDS.publicVideoId, IDS.secondVideoId].join(",")}`]:
    videosLiveCheck,
  [`videos?id=${[IDS.publicVideoId, IDS.privateVideoId, IDS.secondVideoId, OLDER_UPLOAD_ID].join(",")}`]:
    videosOfflineCheck,
  [`playlistItems?playlistId=${uploadsOf(IDS.liveChannelId)}`]:
    uploadsLiveChannel,
  [`playlistItems?playlistId=${uploadsOf(IDS.offlineChannelId)}`]: uploads,
  // Paged listings: the first page has no token, the next one is asked with `&pageToken=`.
  [`playlistItems?playlistId=${IDS.playlistId}`]: playlistItemsPage1,
  [`playlistItems?playlistId=${IDS.playlistId}&pageToken=CAMQAA`]:
    playlistItemsPage2,
  // The series playlists of the channel and the details of the four videos of `playlistId`.
  [`playlistItems?playlistId=${IDS.channelPlaylistIds[1]}`]:
    playlistItemsHebreos,
  [`playlistItems?playlistId=${IDS.channelPlaylistIds[2]}`]:
    playlistItemsNavidad,
  [`videos?id=${IDS.playlistVideoIds.join(",")}`]: videosPlaylistBatch,
  [`playlists?channelId=${IDS.offlineChannelId}`]: channelPlaylistsPage1,
  [`playlists?channelId=${IDS.offlineChannelId}&pageToken=CAIQAA`]:
    channelPlaylistsPage2,
  [`playlists?id=${IDS.playlistId}`]: playlist,
  [`playlists?id=${IDS.missingPlaylistId}`]: playlistMissing,
};

const ROUTE_PARAMS = ["id", "playlistId", "channelId"] as const;

export interface RecordedYoutubeFetch {
  (input: string): Promise<Response>;
  /** URLs requested so far, to assert quota-relevant behavior. */
  requests: string[];
}

/**
 * A `fetch` that serves the YouTube Data API v3 responses recorded in `./fixtures`.
 * It never touches the network: a request with no recorded response answers 404, so a new call in
 * the adapter fails the contract instead of silently going out.
 */
export function createRecordedYoutubeFetch(): RecordedYoutubeFetch {
  const requests: string[] = [];
  const recordedFetch = async (input: string): Promise<Response> => {
    requests.push(input);
    const url = new URL(input);
    if (url.searchParams.get("key") !== RECORDED_YOUTUBE_API_KEY) {
      return Response.json(
        { error: { code: 400, message: "API key not valid" } },
        { status: 400 },
      );
    }
    const endpoint = url.pathname.split("/").pop() ?? "";
    const param = ROUTE_PARAMS.find((name) => url.searchParams.has(name));
    const pageToken = url.searchParams.get("pageToken");
    const route = `${endpoint}?${param}=${param ? url.searchParams.get(param) : ""}${pageToken ? `&pageToken=${pageToken}` : ""}`;
    const fixture = RECORDED_RESPONSES[route];
    if (!fixture) {
      return Response.json(
        { error: { code: 404, message: `No recording for ${route}` } },
        { status: 404 },
      );
    }
    return Response.json(fixture);
  };
  return Object.assign(recordedFetch, { requests });
}

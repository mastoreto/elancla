import {
  AUDIT_ACTIONS,
  type CreateEpisodeBody,
  type CreateEpisodeResponse,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import type { VideoInfo } from "../../../../core/platforms";
import {
  createDraftRevision,
  InvalidPodcastReferenceError,
  isUniqueViolation,
  nextRevisionNumber,
} from "../../../editorial";
import {
  fetchVideo,
  findOrganizationSermonConfig,
  isVideoLinked,
  toPlatformLinkFields,
  VideoAlreadyLinkedError,
  youtubeWatchUrl,
} from "../../../sermons";
import {
  createEpisodeRow,
  createEpisodeYoutubeLinkRow,
  findShowId,
} from "../../data";
import { buildEpisodeDraft } from "../../domain";

async function createInTransaction(
  ctx: AuthenticatedContext,
  { showId }: CreateEpisodeBody,
  video: VideoInfo | null,
): Promise<CreateEpisodeResponse> {
  return withTransaction(db, async (tx) => {
    const config = await findOrganizationSermonConfig(tx, ctx.organizationId);
    if (!config) throw new NotFoundError("The organization was not found");
    if (!(await findShowId(tx, ctx.organizationId, showId))) {
      throw new InvalidPodcastReferenceError();
    }
    if (video && (await isVideoLinked(tx, ctx.organizationId, video.id))) {
      throw new VideoAlreadyLinkedError();
    }

    const episode = await createEpisodeRow(tx, ctx.organizationId, showId);
    if (video) {
      await createEpisodeYoutubeLinkRow(tx, {
        ...toPlatformLinkFields(video, new Date()),
        organizationId: ctx.organizationId,
        episodeId: episode.id,
        externalId: video.id,
        url: youtubeWatchUrl(video.id),
      });
      const key = {
        organizationId: ctx.organizationId,
        contentType: "PODCAST_EPISODE",
        entityId: episode.id,
      } as const;
      await createDraftRevision(tx, {
        key,
        number: await nextRevisionNumber(tx, key),
        authorId: ctx.user.id,
        snapshot: buildEpisodeDraft({
          video,
          locale: config.defaultLocale,
          timezone: config.timezone,
        }) as unknown as Prisma.InputJsonObject,
      });
    }
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.podcastEpisode.created,
      entity: { type: "podcastEpisode", id: episode.id },
      after: { id: episode.id, showId, videoId: video?.id ?? null },
    });
    return { id: episode.id };
  });
}

/**
 * Creates an episode of a show. With a pasted video it is read again from the platform and, in
 * one transaction, the `PodcastEpisode`, its YouTube `PlatformLink` and a DRAFT revision
 * preloaded with the video's title, description and date go in. Without one the episode has no
 * YouTube and no revision yet (links are added by hand). A bad, private, missing or already
 * linked video, or a show that is not the organization's, creates nothing.
 */
export async function createPodcastEpisode(
  ctx: AuthenticatedContext,
  body: CreateEpisodeBody,
): Promise<CreateEpisodeResponse> {
  const video = body.video === undefined ? null : await fetchVideo(body.video);
  try {
    return await createInTransaction(ctx, body, video);
  } catch (error) {
    // Two requests for the same video race on `@@unique([organizationId, platform, externalId])`.
    if (isUniqueViolation(error)) throw new VideoAlreadyLinkedError();
    throw error;
  }
}

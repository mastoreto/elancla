import { db } from "@ancla/db";
import { getAuth } from "../../src/core/auth";
import type { createFixtures } from "./fixtures";

type Fixtures = ReturnType<typeof createFixtures>;
type State = "PUBLISHED" | "DRAFT" | "PAUSED";

export interface EpisodeSpec {
  showId: string;
  /** Title by language; the episode only exists in these. */
  titles: Record<string, string>;
  publishedOn: string;
  state?: State;
  season?: number;
  number?: number;
  guests?: string[];
  description?: string;
  coverMediaId?: string;
  youtube?: { videoId: string; thumbnailUrl?: string | null };
  spotify?: string;
  apple?: string;
}

/**
 * An isolated church (own organization, es + en) with a site key, a host and a way to create
 * shows and episodes with a chosen editorial state and their platform links. The seeded church is
 * never touched, so counts and orderings can be asserted exactly.
 */
export async function createPodcastWorld(fixtures: Fixtures) {
  const organization = await fixtures.createOrganization("podcast-world");
  await db.organization.update({
    where: { id: organization.id },
    data: { locales: ["es", "en"] },
  });
  const { key } = await fixtures.createSiteKey(organization.id);
  const email = await fixtures.passwordUser(getAuth(), "podcast-world");
  const user = await db.user.findUniqueOrThrow({ where: { email } });

  const makeHost = (name: string) =>
    db.personProfile.create({
      data: {
        organizationId: organization.id,
        name,
        roles: { create: [{ context: "PODCAST_HOST", visible: true }] },
      },
    });
  const host = await makeHost("Marta Conductora");
  const secondHost = await makeHost("Abel Anfitrión");

  async function createShow(spec: {
    slugs: Record<string, string>;
    order?: number;
    hostIds?: string[];
    deletedAt?: Date;
    coverMediaId?: string;
  }): Promise<string> {
    const show = await db.podcastShow.create({
      data: {
        organizationId: organization.id,
        coverMediaId: spec.coverMediaId,
        order: spec.order ?? 0,
        deletedAt: spec.deletedAt,
        translations: {
          create: Object.entries(spec.slugs).map(([locale, slug]) => ({
            locale,
            slug,
            name: `Programa ${slug}`,
            description: `Descripción ${slug}`,
          })),
        },
        hosts: {
          create: (spec.hostIds ?? []).map((personProfileId) => ({
            personProfileId,
          })),
        },
      },
    });
    return show.id;
  }

  let revisionNumber = 0;
  async function createEpisode(spec: EpisodeSpec): Promise<string> {
    const state = spec.state ?? "PUBLISHED";
    const episode = await db.podcastEpisode.create({
      data: {
        organizationId: organization.id,
        showId: spec.showId,
        firstLiveAt: state === "DRAFT" ? null : new Date(spec.publishedOn),
      },
    });
    const link = (
      platform: "YOUTUBE" | "SPOTIFY" | "APPLE_PODCASTS",
      externalId: string,
      url: string,
      extra: { thumbnailUrl?: string | null; durationSeconds?: number } = {},
    ) =>
      db.platformLink.create({
        data: {
          organizationId: organization.id,
          entityType: "PODCAST_EPISODE",
          entityId: episode.id,
          platform,
          externalId,
          url,
          viewCount: platform === "YOUTUBE" ? 777 : undefined,
          ...extra,
        },
      });
    if (spec.youtube) {
      await link(
        "YOUTUBE",
        spec.youtube.videoId,
        `https://www.youtube.com/watch?v=${spec.youtube.videoId}`,
        {
          thumbnailUrl:
            spec.youtube.thumbnailUrl === undefined
              ? `https://i.ytimg.com/vi/${spec.youtube.videoId}/hqdefault.jpg`
              : spec.youtube.thumbnailUrl,
          durationSeconds: 1800,
        },
      );
    }
    if (spec.spotify) {
      await link(
        "SPOTIFY",
        spec.spotify,
        `https://open.spotify.com/episode/${spec.spotify}`,
      );
    }
    if (spec.apple) {
      await link(
        "APPLE_PODCASTS",
        spec.apple,
        `https://podcasts.apple.com/ar/podcast/x/id1?i=${spec.apple}`,
      );
    }
    revisionNumber += 1;
    await db.contentRevision.create({
      data: {
        organizationId: organization.id,
        contentType: "PODCAST_EPISODE",
        entityId: episode.id,
        number: revisionNumber,
        state,
        snapshot: {
          translations: Object.fromEntries(
            Object.entries(spec.titles).map(([locale, title]) => [
              locale,
              {
                title,
                ...(spec.description ? { description: spec.description } : {}),
              },
            ]),
          ),
          ...(spec.season ? { season: spec.season } : {}),
          ...(spec.number ? { number: spec.number } : {}),
          publishedOn: spec.publishedOn,
          guests: spec.guests ?? [],
          ...(spec.coverMediaId ? { coverMediaId: spec.coverMediaId } : {}),
        },
        authorId: user.id,
        publishedAt: state === "DRAFT" ? null : new Date(),
      },
    });
    return episode.id;
  }

  /** A content image stored as `finalize` leaves it. */
  async function createCover(): Promise<string> {
    const id = crypto.randomUUID();
    await db.mediaFile.create({
      data: {
        id,
        organizationId: organization.id,
        purpose: "contentImage",
        status: "ready",
        key: `${organization.id}/${id}`,
        contentType: "image/jpeg",
        size: 2048,
        originalName: "portada.jpg",
        variants: [
          {
            width: 1280,
            height: 720,
            format: "webp",
            key: `${organization.id}/${id}/1280.webp`,
            size: 100,
          },
          {
            width: 1280,
            height: 720,
            format: "avif",
            key: `${organization.id}/${id}/1280.avif`,
            size: 80,
          },
        ],
      },
    });
    return id;
  }

  return {
    organizationId: organization.id,
    slug: organization.slug,
    key,
    hostId: host.id,
    secondHostId: secondHost.id,
    createShow,
    createEpisode,
    createCover,
  };
}

export type PodcastWorld = Awaited<ReturnType<typeof createPodcastWorld>>;

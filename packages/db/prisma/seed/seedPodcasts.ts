import { podcastEpisodeSnapshot } from "@ancla/contracts";
import type { PrismaClient } from "../../src";
import {
  SEED_PODCAST_EPISODES,
  SEED_PODCAST_HOST_NAME,
  SEED_PODCAST_HOST_TITLES,
  SEED_PODCAST_SHOW,
  type SeedPodcastEpisode,
} from "./elAnclaPodcasts";
import { findAuthorUserId, toJson } from "./seedHelpers";

const URL_DATE_HOUR_UTC = 15;
const SPOTIFY_EPISODE_URL = "https://open.spotify.com/episode/";

function entries(texts: Record<string, string>): [string, string][] {
  return Object.entries(texts);
}

/** The PODCAST_HOST role goes on the existing team profile when there is one. */
async function ensureHostProfile(
  client: PrismaClient,
  organizationId: string,
): Promise<string> {
  const role = {
    context: "PODCAST_HOST" as const,
    visible: true,
    order: 0,
    translations: {
      create: entries(SEED_PODCAST_HOST_TITLES).map(([locale, title]) => ({
        locale,
        title,
      })),
    },
  };
  const existing = await client.personProfile.findFirst({
    where: { organizationId, name: SEED_PODCAST_HOST_NAME },
    select: { id: true, roles: { select: { context: true } } },
  });
  if (!existing) {
    const created = await client.personProfile.create({
      data: {
        organizationId,
        name: SEED_PODCAST_HOST_NAME,
        roles: { create: role },
      },
    });
    return created.id;
  }
  if (!existing.roles.some(({ context }) => context === "PODCAST_HOST")) {
    await client.personRole.create({
      data: { ...role, personProfileId: existing.id },
    });
  }
  return existing.id;
}

function liveDateOf(episode: SeedPodcastEpisode): Date {
  return new Date(`${episode.publishedOn}T${URL_DATE_HOUR_UTC}:00:00.000Z`);
}

/**
 * Dev data for the podcasts: the PODCAST_HOST role for one person from the team, one show and 2
 * live episodes (es/en/pt), the first with a Spotify link typed by hand. Idempotent by emptiness:
 * once the organization has any show the seed leaves them alone, so CRM edits survive. Revisions
 * are written PUBLISHED directly (what `publish` leaves), so their author is the oldest user
 * holding a role; without one the podcasts wait for the next run, like the sermons. Needs the
 * people seed first. Never calls any platform.
 */
export async function seedPodcasts(
  client: PrismaClient,
  organizationId: string,
): Promise<void> {
  const existing = await client.podcastShow.count({
    where: { organizationId },
  });
  if (existing > 0) return;

  const authorId = await findAuthorUserId(client, organizationId);
  if (!authorId) {
    console.info("Podcasts skipped: no user to author the revisions yet.");
    return;
  }

  const hostId = await ensureHostProfile(client, organizationId);
  const show = await client.podcastShow.create({
    data: {
      organizationId,
      hosts: { create: { personProfileId: hostId } },
      translations: {
        create: entries(SEED_PODCAST_SHOW.names).map(([locale, name]) => ({
          locale,
          name,
          slug: SEED_PODCAST_SHOW.slugs[
            locale as keyof typeof SEED_PODCAST_SHOW.slugs
          ],
          description:
            SEED_PODCAST_SHOW.descriptions[
              locale as keyof typeof SEED_PODCAST_SHOW.descriptions
            ],
        })),
      },
    },
  });

  for (const episode of SEED_PODCAST_EPISODES) {
    const liveAt = liveDateOf(episode);
    const row = await client.podcastEpisode.create({
      data: { organizationId, showId: show.id, firstLiveAt: liveAt },
    });
    if (episode.spotifyEpisodeId) {
      await client.platformLink.create({
        data: {
          organizationId,
          entityType: "PODCAST_EPISODE",
          entityId: row.id,
          platform: "SPOTIFY",
          externalId: episode.spotifyEpisodeId,
          url: `${SPOTIFY_EPISODE_URL}${episode.spotifyEpisodeId}`,
        },
      });
    }
    const snapshot = podcastEpisodeSnapshot.parse({
      translations: episode.translations,
      season: episode.season,
      number: episode.number,
      publishedOn: episode.publishedOn,
      guests: episode.guests,
    });
    await client.contentRevision.create({
      data: {
        organizationId,
        contentType: "PODCAST_EPISODE",
        entityId: row.id,
        number: 1,
        state: "PUBLISHED",
        snapshot: toJson(snapshot),
        authorId,
        publishedAt: liveAt,
      },
    });
  }
}

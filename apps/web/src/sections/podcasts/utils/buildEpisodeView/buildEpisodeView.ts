import type { PublicPodcastEpisode } from '@ancla/content';
import { formatDuration } from 'src/utils/formatDuration';
import { formatPreachedOn } from 'src/utils/formatPreachedOn';
import { thumbnailUrl, watchUrl } from 'src/utils/youtubeUrls';
import type { EpisodeLinkView, EpisodeView } from '../../types';
import { buildEpisodeAnchor } from '../buildEpisodeAnchor';
import { getCoverSources } from '../getCoverSources';

const isHttps = (url: string): boolean => url.startsWith('https://');

/**
 * Turns an API episode into what its card shows. The poster is its own cover, else the YouTube
 * still of its video. Links are YouTube (from the video) first, then the manual ones; anything
 * that is not https is dropped.
 */
export function buildEpisodeView(
  episode: PublicPodcastEpisode,
  lang: string
): EpisodeView {
  const links: EpisodeLinkView[] = [
    ...(episode.videoId
      ? [{ platform: 'youtube' as const, url: watchUrl(episode.videoId) }]
      : []),
    ...episode.links.filter((link) => isHttps(link.url)),
  ];
  const poster =
    getCoverSources(episode.cover) ??
    (episode.videoId
      ? {
          src: thumbnailUrl(episode.videoId),
          srcset: null,
          kind: 'thumbnail' as const,
        }
      : null);

  return {
    title: episode.title,
    description: episode.description,
    dateLabel: formatPreachedOn(episode.publishedOn, lang),
    durationLabel: formatDuration(episode.durationSeconds),
    season: episode.season,
    number: episode.number,
    anchor: buildEpisodeAnchor(episode.season, episode.number),
    guests: episode.guests,
    poster,
    videoId: episode.videoId,
    links,
  };
}

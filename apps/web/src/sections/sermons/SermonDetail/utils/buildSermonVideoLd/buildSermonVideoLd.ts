import type { PublicSermon, SiteConfig } from '@ancla/content';
import { isoDuration } from 'src/utils/isoDuration';
import { buildVideoLd } from 'src/utils/seo';
import { embedUrl } from 'src/utils/youtubeUrls';
import { getSermonImage } from '../getSermonImage';

interface Input {
  sermon: Pick<
    PublicSermon,
    | 'title'
    | 'summary'
    | 'seoDescription'
    | 'videoId'
    | 'cover'
    | 'durationSeconds'
    | 'uploadedAt'
    | 'preachedOn'
  >;
  /** Absolute canonical URL of the sermon page. */
  canonical: string;
  /** BCP 47 tag of the page language. */
  language: string;
  site: SiteConfig;
}

/**
 * `VideoObject` of a sermon. `uploadDate` is when the video went up on the platform, or the day
 * it was preached when that is unknown; the description falls back to the title because search
 * engines require one.
 */
export function buildSermonVideoLd({
  sermon,
  canonical,
  language,
  site,
}: Input) {
  return buildVideoLd({
    name: sermon.title,
    description: sermon.seoDescription ?? sermon.summary ?? sermon.title,
    thumbnailUrl: getSermonImage(sermon),
    uploadDate: sermon.uploadedAt ?? sermon.preachedOn,
    duration: isoDuration(sermon.durationSeconds),
    embedUrl: embedUrl(sermon.videoId),
    url: canonical,
    language,
    site,
  });
}

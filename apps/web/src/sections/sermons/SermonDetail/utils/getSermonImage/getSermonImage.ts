import type { PublicSermonCover } from '@ancla/content';
import { buildPhotoSrcSet } from 'src/utils/buildPhotoSrcSet';
import { thumbnailUrl } from 'src/utils/youtubeUrls';

/**
 * The picture of a sermon for sharing and structured data: its own cover (largest variant), else
 * the platform's thumbnail the API sends, else the one YouTube keeps for the video.
 */
export function getSermonImage(sermon: {
  cover: PublicSermonCover | null;
  videoId: string;
}): string {
  const { cover, videoId } = sermon;
  if (cover?.kind === 'image') {
    const photo = buildPhotoSrcSet(cover.images);
    if (photo) return photo.src;
  }
  if (cover?.kind === 'thumbnail') return cover.url;
  return thumbnailUrl(videoId);
}

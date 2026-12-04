import type { PublicPodcastCover } from '@ancla/content';
import { buildPhotoSrcSet } from 'src/utils/buildPhotoSrcSet';
import type { CoverSources } from '../../types';

/** The image of a podcast cover: its own artwork (largest variant as `src`) or a platform thumbnail. */
export function getCoverSources(
  cover: PublicPodcastCover | null
): CoverSources | null {
  if (!cover) return null;
  if (cover.kind === 'thumbnail') {
    return { src: cover.url, srcset: null, kind: 'thumbnail' };
  }
  const photo = buildPhotoSrcSet(cover.images);
  return photo ? { src: photo.src, srcset: photo.srcset, kind: 'image' } : null;
}

import { embedUrl } from 'src/utils/youtubeUrls';

const IFRAME_ALLOW =
  'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen';

/**
 * Swaps the poster of a player for the YouTube iframe. The embed (and its requests) only exists
 * after the visitor asks for it; without JS the poster is a plain link to the video.
 */
function mountPlayer(player: HTMLElement): void {
  const { videoId, iframeTitle } = player.dataset;
  if (!videoId) return;

  const frame = document.createElement('iframe');
  frame.src = embedUrl(videoId, true);
  frame.title = iframeTitle ?? '';
  frame.allow = IFRAME_ALLOW;
  frame.loading = 'lazy';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  player.replaceChildren(frame);
  frame.focus();
}

/** Binds every sermon player of the page once; safe to call on each navigation. */
export function initSermonPlayers(): void {
  for (const player of document.querySelectorAll<HTMLElement>(
    '[data-sermon-player]'
  )) {
    if (player.dataset.bound) continue;
    player.dataset.bound = 'true';
    player
      .querySelector<HTMLElement>('[data-sermon-play]')
      ?.addEventListener('click', (event) => {
        event.preventDefault();
        mountPlayer(player);
      });
  }
}

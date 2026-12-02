import { embedUrl } from 'src/utils/youtubeUrls';

const IFRAME_ALLOW =
  'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen';

/**
 * Swaps the poster of an episode for the YouTube iframe (privacy-enhanced domain). The embed, and
 * every request it makes, only exists after the visitor asks for it; without JS the poster is a
 * plain link to the video.
 */
function mountPlayer(player: HTMLElement): void {
  const { videoId, iframeTitle } = player.dataset;
  if (!videoId) return;

  const frame = document.createElement('iframe');
  frame.src = embedUrl(videoId, true);
  frame.title = iframeTitle ?? '';
  frame.allow = IFRAME_ALLOW;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.allowFullscreen = true;
  player.replaceChildren(frame);
  frame.focus();
}

/** Binds every episode player of the page once; safe to call on each navigation. */
export function initPodcastPlayers(): void {
  for (const player of document.querySelectorAll<HTMLElement>(
    '[data-podcast-player]'
  )) {
    if (player.dataset.bound) continue;
    player.dataset.bound = 'true';
    player
      .querySelector<HTMLElement>('[data-podcast-play]')
      ?.addEventListener('click', (event) => {
        event.preventDefault();
        mountPlayer(player);
      });
  }
}

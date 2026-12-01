import type { LiveState } from 'src/scripts/live';
import { embedUrl, watchUrl } from 'src/utils/youtubeUrls';

/** Swaps the hero between the live stream and the featured sermon when `ancla:live` fires. */
export function initLiveHero(signal: AbortSignal): void {
  const hero = document.querySelector<HTMLElement>('[data-sermons-hero]');
  if (!hero) return;
  const frame = hero.querySelector<HTMLIFrameElement>('[data-player]');
  const title = hero.querySelector<HTMLElement>('[data-player-title]');
  const eyebrow = hero.querySelector<HTMLElement>('[data-player-eyebrow]');
  const link = hero.querySelector<HTMLAnchorElement>('[data-player-link]');

  function show(videoId: string, name: string, meta: string): void {
    if (frame) frame.src = embedUrl(videoId);
    if (title) title.textContent = name;
    if (eyebrow) eyebrow.textContent = meta;
  }

  document.addEventListener(
    'ancla:live',
    (event) => {
      const state = (event as CustomEvent<LiveState>).detail;
      if (state.live === (hero.dataset.live === 'true')) return;
      // The server rendered the page without a player (no videos yet): easiest is to render it again.
      if (!frame) return location.reload();
      hero.dataset.live = String(state.live);

      if (state.live && state.id) {
        show(state.id, state.title ?? '', hero.dataset.liveMeta ?? '');
        hero
          .querySelector<HTMLAnchorElement>('[data-live-link]')
          ?.setAttribute('href', watchUrl(state.id));
        return;
      }
      const { featuredId, featuredTitle, featuredMeta, featuredHref } =
        hero.dataset;
      if (!featuredId) return;
      show(featuredId, featuredTitle ?? '', featuredMeta ?? '');
      if (link && featuredHref) link.href = featuredHref;
    },
    { signal }
  );
}

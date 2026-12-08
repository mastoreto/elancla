import { buildStoryTimeline } from './buildStoryTimeline';

/** Anchor of the invitation; arriving with it skips straight to the end. */
const INVITATION_HASH = '#invitacion';

interface StoryControls {
  skip: HTMLElement;
  replay: HTMLElement;
}

function showControls(controls: StoryControls, playing: boolean): void {
  controls.skip.hidden = !playing;
  controls.replay.hidden = playing;
}

/** Brings the invitation into view after the story, unless the visitor already scrolled. */
function revealInvitation(scrollAtStart: number): void {
  if (window.scrollY !== scrollAtStart) return;
  document
    .querySelector(INVITATION_HASH)
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Plays the nativity story once on arrival, with Skip while it runs and Watch again after.
 * With reduced motion it does nothing: the page already rests on the last frame.
 */
export async function mountStory(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-nativity-story]');
  if (!root) return;
  const stage = root.querySelector('svg');
  const skip = root.querySelector<HTMLElement>('[data-story-skip]');
  const replay = root.querySelector<HTMLElement>('[data-story-replay]');
  if (!stage || !skip || !replay) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    stage.dataset.ready = '';
    return;
  }

  const { gsap, whenUnlocked } = await import('src/scripts/lenis');
  const controls = { skip, replay };
  let scrollAtStart = window.scrollY;
  const tl = buildStoryTimeline(gsap, root);
  tl.eventCallback('onComplete', () => {
    showControls(controls, false);
    revealInvitation(scrollAtStart);
  });
  stage.dataset.ready = '';

  const play = (): void => {
    scrollAtStart = window.scrollY;
    showControls(controls, true);
    tl.restart();
  };
  const finish = (): void => {
    // Skipping is not the story ending on its own: never scroll the visitor away.
    scrollAtStart = Number.NaN;
    tl.progress(1);
    showControls(controls, false);
  };

  skip.addEventListener('click', finish);
  replay.addEventListener('click', play);
  document.addEventListener('astro:before-swap', () => tl.kill(), {
    once: true,
  });

  if (window.location.hash === INVITATION_HASH) finish();
  else whenUnlocked(play);
}

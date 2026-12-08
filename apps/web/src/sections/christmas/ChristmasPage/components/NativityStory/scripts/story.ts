import { buildStoryTimeline } from './buildStoryTimeline';
import { enterLandscape, leaveFullscreen, portraitPhone } from './landscape';
import type { Timeline } from './sceneTweens';

/** Anchor of the invitation; arriving with it skips straight to the end. */
const INVITATION_HASH = '#invitacion';

interface StoryElements {
  root: HTMLElement;
  stage: SVGSVGElement;
  skip: HTMLElement;
  replay: HTMLElement;
  hint: HTMLElement;
  start: HTMLElement;
  hintSkip: HTMLElement;
}

function findElements(): StoryElements | null {
  const root = document.querySelector<HTMLElement>('[data-nativity-story]');
  if (!root) return null;
  const pick = <T extends Element>(selector: string) =>
    root.querySelector<T>(selector);
  const elements = {
    root,
    stage: pick<SVGSVGElement>('svg'),
    skip: pick<HTMLElement>('[data-story-skip]'),
    replay: pick<HTMLElement>('[data-story-replay]'),
    hint: pick<HTMLElement>('[data-rotate-hint]'),
    start: pick<HTMLElement>('[data-rotate-start]'),
    hintSkip: pick<HTMLElement>('[data-rotate-skip]'),
  };
  return Object.values(elements).every(Boolean)
    ? (elements as StoryElements)
    : null;
}

/** Landscape fills the screen (cropping a little); upright shows the whole frame instead. */
function fitStage(stage: SVGSVGElement, upright: boolean): void {
  stage.setAttribute(
    'preserveAspectRatio',
    upright ? 'xMidYMid meet' : 'xMidYMid slice'
  );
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
 * A phone held upright first sees the rotate hint; turning it (or "Start") begins the story.
 * With reduced motion it only fits the frame: the page already rests on the last scene.
 */
export async function mountStory(): Promise<void> {
  const els = findElements();
  if (!els) return;
  const upright = portraitPhone();
  const fit = () => fitStage(els.stage, upright.matches);
  fit();
  upright.addEventListener('change', fit);
  document.addEventListener(
    'astro:before-swap',
    () => upright.removeEventListener('change', fit),
    { once: true }
  );

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.stage.dataset.ready = '';
    return;
  }
  const { gsap, whenUnlocked } = await import('src/scripts/lenis');
  const tl = buildStoryTimeline(gsap, els.root);
  els.stage.dataset.ready = '';
  const story = bindStory(els, tl, upright);
  document.addEventListener('astro:before-swap', story.destroy, { once: true });

  if (window.location.hash === INVITATION_HASH) story.finish();
  else whenUnlocked(story.begin);
}

interface StoryHandle {
  begin: () => void;
  finish: () => void;
  destroy: () => void;
}

/** Wires play, skip, replay and the rotate hint to the timeline. */
function bindStory(
  els: StoryElements,
  tl: Timeline,
  upright: MediaQueryList
): StoryHandle {
  let scrollAtStart = window.scrollY;
  const setPlaying = (playing: boolean): void => {
    els.skip.hidden = !playing;
    els.replay.hidden = playing;
  };
  const play = (): void => {
    els.hint.hidden = true;
    scrollAtStart = window.scrollY;
    setPlaying(true);
    tl.restart();
  };
  const begin = (): void => {
    if (!upright.matches) {
      play();
      return;
    }
    tl.pause(0);
    els.skip.hidden = true;
    els.replay.hidden = true;
    els.hint.hidden = false;
  };
  const finish = (): void => {
    // Skipping is not the story ending on its own: never scroll the visitor away.
    scrollAtStart = Number.NaN;
    els.hint.hidden = true;
    tl.progress(1);
    setPlaying(false);
  };
  const onRotate = (): void => {
    if (!upright.matches && !els.hint.hidden) play();
  };
  const onStart = async (): Promise<void> => {
    await enterLandscape(els.root);
    if (!els.hint.hidden) play();
  };

  tl.eventCallback('onComplete', async () => {
    setPlaying(false);
    await leaveFullscreen();
    revealInvitation(scrollAtStart);
  });
  els.skip.addEventListener('click', finish);
  els.replay.addEventListener('click', begin);
  els.start.addEventListener('click', onStart);
  els.hintSkip.addEventListener('click', finish);
  upright.addEventListener('change', onRotate);

  const destroy = (): void => {
    tl.kill();
    upright.removeEventListener('change', onRotate);
  };
  return { begin, finish, destroy };
}

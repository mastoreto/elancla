import type { gsap as Gsap } from 'gsap';
import { STORY_END_EVENT, STORY_START_EVENT } from '../../../data/storyEvents';
import { buildStoryTimeline } from './buildStoryTimeline';
import { enterLandscape, leaveFullscreen, portraitPhone } from './landscape';
import type { Timeline } from './sceneTweens';
import { hasSeenStory, rememberStorySeen } from './storySeen';

/** Anchor of the invitation; arriving with it goes straight to the invitation. */
const INVITATION_HASH = '#invitacion';
/** The last frame stays a moment before the story fades away. */
const FINAL_HOLD = 1.5;
const REVEAL = { ended: 1.4, skipped: 0.5 };
const SCROLL_LOCK = 'overflow-hidden';
/** The frame the start screen waits on: the first scene's sky is up, the star not yet. */
const WAITING_FRAME = 0.55;
/** How long the start screen takes to fade into the story. */
const HINT_FADE = 0.6;

interface StoryElements {
  root: HTMLElement;
  stage: SVGSVGElement;
  skip: HTMLElement;
  hint: HTMLElement;
  start: HTMLElement;
  pause: HTMLElement;
  hintSkip: HTMLElement;
  replay: HTMLElement;
  invitation: HTMLElement;
  invitationTitle: HTMLElement;
}

function findElements(): StoryElements | null {
  const root = document.querySelector<HTMLElement>('[data-nativity-story]');
  if (!root) return null;
  const inStory = <T extends Element>(selector: string) =>
    root.querySelector<T>(selector);
  const inPage = <T extends Element>(selector: string) =>
    document.querySelector<T>(selector);
  const elements = {
    root,
    stage: inStory<SVGSVGElement>('svg'),
    skip: inStory<HTMLElement>('[data-story-skip]'),
    hint: inStory<HTMLElement>('[data-rotate-hint]'),
    start: inStory<HTMLElement>('[data-rotate-start]'),
    pause: inStory<HTMLElement>('[data-rotate-pause]'),
    hintSkip: inStory<HTMLElement>('[data-rotate-skip]'),
    replay: inPage<HTMLElement>('[data-story-replay]'),
    invitation: inPage<HTMLElement>('[data-invitation]'),
    invitationTitle: inPage<HTMLElement>('[data-invitation] h1'),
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

/**
 * The story as a presentation: a fixed, full-screen layer that fades away to reveal the
 * invitation behind it. The page does not scroll while it is on. On a first visit it waits on
 * a start screen: that tap puts it full screen and in landscape. Once watched (or skipped) a
 * cookie remembers it, and later visits go straight to the invitation, with "Watch again" to
 * play it on demand. With reduced motion it never shows.
 */
export async function mountStory(): Promise<void> {
  const els = findElements();
  if (!els) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const upright = portraitPhone();
  const fit = () => fitStage(els.stage, upright.matches);
  fit();
  upright.addEventListener('change', fit);

  const { gsap, whenUnlocked } = await import('src/scripts/lenis');
  const tl = buildStoryTimeline(gsap, els.root);
  const story = bindStory({ els, tl, gsap, upright });
  els.replay.hidden = false;
  document.addEventListener(
    'astro:before-swap',
    () => {
      story.destroy();
      upright.removeEventListener('change', fit);
    },
    { once: true }
  );

  if (window.location.hash === INVITATION_HASH || hasSeenStory()) return;
  story.present();
  whenUnlocked(story.begin);
}

interface StoryHandle {
  present: () => void;
  begin: () => void;
  destroy: () => void;
}

interface StoryParts {
  els: StoryElements;
  tl: Timeline;
  gsap: typeof Gsap;
  upright: MediaQueryList;
}

/** Wires the layer, the timeline, Skip, the rotate hint and Watch again together. */
function bindStory({ els, tl, gsap, upright }: StoryParts): StoryHandle {
  const setOnScreen = (onScreen: boolean): void => {
    els.root.hidden = !onScreen;
    els.invitation.inert = onScreen;
    document.documentElement.classList.toggle(SCROLL_LOCK, onScreen);
  };
  const present = (): void => {
    window.scrollTo(0, 0);
    // A fade-out still running (a quick replay) must not hide the story again.
    gsap.killTweensOf(els.root);
    gsap.set(els.root, { autoAlpha: 1, scale: 1 });
    setOnScreen(true);
  };
  // The last frame holds (still full screen), then the story leaves full screen and fades out
  // together, and the invitation takes the screen. Hiding never waits on the browser.
  const reveal = (duration: number, delay = 0): void => {
    playing = false;
    els.pause.hidden = true;
    rememberStorySeen();
    gsap.to(els.root, {
      autoAlpha: 0,
      scale: 1.04,
      duration,
      delay,
      ease: 'power2.inOut',
      onStart: () => {
        void leaveFullscreen();
      },
      onComplete: () => {
        setOnScreen(false);
        document.dispatchEvent(new CustomEvent(STORY_END_EVENT));
        els.invitationTitle.focus({ preventScroll: true });
      },
    });
  };
  let playing = false;
  // Held upright while playing (no landscape lock, as on iOS): wait until it is turned back.
  const guardOrientation = (): void => {
    if (!playing) return;
    const paused = upright.matches;
    els.pause.hidden = !paused;
    if (paused) tl.pause();
    else tl.resume();
  };
  /** Plays from `from` (the waiting frame when leaving the start screen, 0 on "Watch again"). */
  const play = (from = 0): void => {
    gsap.to(els.hint, {
      autoAlpha: 0,
      duration: HINT_FADE,
      onComplete: () => {
        els.hint.hidden = true;
      },
    });
    els.skip.hidden = false;
    playing = true;
    tl.play(from);
    guardOrientation();
    els.root.dataset.started = '';
    document.dispatchEvent(new CustomEvent(STORY_START_EVENT));
  };
  // Full screen needs a tap, so the story always opens on the start screen.
  const begin = (): void => {
    tl.pause(WAITING_FRAME);
    els.skip.hidden = true;
    els.hint.hidden = false;
    gsap.set(els.hint, { autoAlpha: 1 });
  };
  const skip = (): void => {
    tl.pause();
    els.skip.hidden = true;
    reveal(REVEAL.skipped);
  };
  // "Watch again" is itself a tap: go full screen and play right away.
  const replay = async (): Promise<void> => {
    present();
    await enterLandscape(els.root);
    play();
  };
  const onStart = async (): Promise<void> => {
    await enterLandscape(els.root);
    if (!playing) play(WAITING_FRAME);
  };
  // Turning the phone sideways on the start screen also starts the story (what the screen asks
  // for, and the only way on iPhone, where a tap cannot go full screen anyway). Without a tap
  // the browser keeps the page as it is: no full screen.
  const onOrientation = (): void => {
    if (!playing && !els.hint.hidden && !upright.matches) {
      play(WAITING_FRAME);
      return;
    }
    guardOrientation();
  };

  tl.eventCallback('onComplete', () => {
    els.skip.hidden = true;
    reveal(REVEAL.ended, FINAL_HOLD);
  });
  els.skip.addEventListener('click', skip);
  els.hintSkip.addEventListener('click', (event) => {
    event.preventDefault();
    skip();
  });
  els.start.addEventListener('click', onStart);
  els.replay.addEventListener('click', replay);
  upright.addEventListener('change', onOrientation);

  const destroy = (): void => {
    tl.kill();
    gsap.killTweensOf(els.root);
    upright.removeEventListener('change', onOrientation);
    document.documentElement.classList.remove(SCROLL_LOCK);
  };
  return { present, begin, destroy };
}

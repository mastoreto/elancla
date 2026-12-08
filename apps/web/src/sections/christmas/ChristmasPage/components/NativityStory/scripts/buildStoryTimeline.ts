import type { gsap as Gsap } from 'gsap';
import {
  CROSSFADE,
  SCENES,
  type SceneName,
  VERSE_WINDOWS,
} from '../data/storyTimeline';
import { SCENE_TWEENS, type Timeline } from './sceneTweens';

const SCENE_NAMES = Object.keys(SCENES) as SceneName[];
const LAST_SCENE = SCENE_NAMES[SCENE_NAMES.length - 1];

/** Each scene fades in at its start and out at its end; the last one stays on screen. */
function addScenes(tl: Timeline, root: HTMLElement): void {
  for (const name of SCENE_NAMES) {
    const scene = root.querySelector(`[data-scene="${name}"]`);
    if (!scene) continue;
    const window = SCENES[name];
    tl.fromTo(
      scene,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: CROSSFADE },
      window.start
    );
    if (name !== LAST_SCENE)
      tl.to(scene, { autoAlpha: 0, duration: CROSSFADE }, window.end);
    SCENE_TWEENS[name](tl, scene, window);
  }
}

/** Isaiah 9:6 as subtitles: one fragment at a time; the last one stays with its reference. */
function addVerse(tl: Timeline, root: HTMLElement): void {
  const lines = root.querySelectorAll('[data-verse]');
  lines.forEach((line, index) => {
    const window = VERSE_WINDOWS[index];
    if (!window) return;
    const [start, end] = window;
    tl.fromTo(
      line,
      { autoAlpha: 0, y: 6 },
      { autoAlpha: 1, y: 0, duration: 0.5 },
      start
    );
    if (index < lines.length - 1)
      tl.to(line, { autoAlpha: 0, duration: 0.4 }, end - 0.4);
  });
}

/** Background stars come on in random order. They live in a shared symbol, so this lights every sky. */
function addTwinkle(tl: Timeline, root: HTMLElement): void {
  const stars = root.querySelectorAll('[data-twinkle]');
  tl.fromTo(
    stars,
    { opacity: 0 },
    { opacity: 1, duration: 1.2, stagger: { each: 0.05, from: 'random' } },
    0
  );
}

/** The whole 45 s story, paused; the caller decides when to play it. */
export function buildStoryTimeline(
  gsap: typeof Gsap,
  root: HTMLElement
): Timeline {
  const tl = gsap.timeline({ paused: true });
  addTwinkle(tl, root);
  addScenes(tl, root);
  addVerse(tl, root);
  return tl;
}

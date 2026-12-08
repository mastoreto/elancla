import type { gsap } from 'gsap';
import type { SceneName } from '../data/storyTimeline';

export type Timeline = ReturnType<typeof gsap.timeline>;

interface SceneWindow {
  start: number;
  end: number;
}

type SceneTween = (tl: Timeline, scene: Element, window: SceneWindow) => void;

const all = (scene: Element, selector: string): Element[] =>
  Array.from(scene.querySelectorAll(selector));

/** Walking figures: a short up-and-down step for as long as the scene lasts. */
function bob(tl: Timeline, scene: Element, { start, end }: SceneWindow): void {
  const STEP = 0.25;
  const steps = Math.floor((end - start) / STEP);
  tl.to(
    all(scene, '[data-bob]'),
    {
      y: -1.5,
      duration: STEP,
      yoyo: true,
      repeat: steps,
      stagger: 0.1,
      ease: 'sine.inOut',
    },
    start
  );
}

// Scene 1: the star dazzles, dims, and the camera pulls back from it to the shepherds.
const star: SceneTween = (tl, scene, { start }) => {
  const origin = '241 31';
  tl.fromTo(
    all(scene, '[data-star]'),
    { opacity: 0 },
    { opacity: 1, duration: 0.5 },
    start + 1.3
  )
    .fromTo(
      all(scene, '[data-flare]'),
      { opacity: 0, scale: 0.4, svgOrigin: origin },
      { opacity: 1, scale: 1.7, duration: 0.9, ease: 'power2.out' },
      start + 1.2
    )
    .to(
      all(scene, '[data-flare]'),
      { opacity: 0.35, scale: 1, duration: 1.6, ease: 'power2.inOut' },
      start + 2.1
    )
    .fromTo(
      all(scene, '[data-camera]'),
      { scale: 3, svgOrigin: origin },
      { scale: 1, duration: 3.4, ease: 'power2.inOut' },
      start + 4.2
    );
};

// Scene 2: the wise men appear one by one, pointing; the camera leans towards the star.
const kings: SceneTween = (tl, scene, { start, end }) => {
  tl.fromTo(
    all(scene, '[data-figure]'),
    { opacity: 0, y: 8 },
    { opacity: 1, y: 0, duration: 0.8, stagger: 0.35, ease: 'power2.out' },
    start + 0.4
  ).fromTo(
    all(scene, '[data-camera]'),
    { scale: 1, svgOrigin: '249 39' },
    { scale: 1.08, duration: end - start, ease: 'none' },
    start
  );
};

// Scene 3: houses slide by while the wise men walk towards the palace.
const city: SceneTween = (tl, scene, window) => {
  const duration = window.end - window.start;
  tl.fromTo(
    all(scene, '[data-parallax]'),
    { x: 0 },
    { x: -50, duration, ease: 'none' },
    window.start
  ).fromTo(
    all(scene, '[data-walkers]'),
    { x: -60 },
    { x: 40, duration, ease: 'none' },
    window.start
  );
  bob(tl, scene, window);
};

// Scene 4: Herod, then his thought grows and the star gets crossed out.
const herod: SceneTween = (tl, scene, { start }) => {
  tl.fromTo(
    all(scene, '[data-figure]'),
    { opacity: 0, y: 10 },
    { opacity: 1, y: 0, duration: 0.8 },
    start + 0.2
  )
    .fromTo(
      all(scene, '[data-bubble]'),
      { scale: 0, transformOrigin: '50% 50%' },
      { scale: 1, duration: 0.3, stagger: 0.3, ease: 'back.out(2)' },
      start + 1
    )
    .fromTo(
      all(scene, '[data-thought]'),
      { opacity: 0, scale: 0.6, transformOrigin: '0% 100%' },
      { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.6)' },
      start + 1.6
    )
    .fromTo(
      all(scene, '[data-cross]'),
      { attr: { 'stroke-dashoffset': 1 } },
      {
        attr: { 'stroke-dashoffset': 0 },
        duration: 0.45,
        stagger: 0.35,
        ease: 'power1.inOut',
      },
      start + 2.8
    );
};

// Scene 5: the star comes back and the wise men take the other road.
const road: SceneTween = (tl, scene, window) => {
  tl.fromTo(
    all(scene, '[data-star]'),
    { opacity: 0, scale: 0.5, transformOrigin: '50% 50%' },
    { opacity: 1, scale: 1, duration: 0.8 },
    window.start + 0.6
  ).fromTo(
    all(scene, '[data-walkers]'),
    { x: 0 },
    { x: 60, duration: window.end - window.start, ease: 'none' },
    window.start
  );
  bob(tl, scene, window);
};

// Scene 6: two groups converge on the manger while the star settles over the roof.
const meeting: SceneTween = (tl, scene, window) => {
  const { start } = window;
  tl.fromTo(
    all(scene, '[data-from-left]'),
    { x: -90 },
    { x: 0, duration: 3.5, ease: 'power2.out' },
    start
  )
    .fromTo(
      all(scene, '[data-from-right]'),
      { x: 90 },
      { x: 0, duration: 3.5, ease: 'power2.out' },
      start
    )
    .fromTo(
      all(scene, '[data-star]'),
      { y: -30 },
      { y: 0, duration: 2, ease: 'power2.inOut' },
      start + 2.5
    );
  bob(tl, scene, { start, end: start + 3.5 });
};

// Scene 7a: each wise man kneels and leaves his gift.
const gifts: SceneTween = (tl, scene, { start }) => {
  tl.fromTo(
    all(scene, '[data-offering]'),
    { opacity: 0, y: 6 },
    { opacity: 1, y: 0, duration: 0.6, stagger: 0.8 },
    start + 0.3
  );
};

// Scene 7b: the light from the manger grows on their faces.
const gaze: SceneTween = (tl, scene, { start, end }) => {
  tl.fromTo(
    all(scene, '[data-light]'),
    { opacity: 0.2 },
    { opacity: 1, duration: end - start, ease: 'sine.inOut' },
    start
  );
};

// Scene 7c: hold on the child, then pull back to the whole stable seen from above.
const aerial: SceneTween = (tl, scene, { start }) => {
  tl.fromTo(
    all(scene, '[data-camera]'),
    { scale: 5, svgOrigin: '180 100' },
    { scale: 1, duration: 2.8, ease: 'power2.inOut' },
    start + 1.2
  );
};

export const SCENE_TWEENS: Record<SceneName, SceneTween> = {
  star,
  kings,
  city,
  herod,
  road,
  meeting,
  gifts,
  gaze,
  aerial,
};

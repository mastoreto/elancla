import type { Howl } from 'howler';
import { STORY_START_EVENT } from '../../../data/storyEvents';

/** Background level: present under the story without covering it. */
const VOLUME = 0.35;
const FADE_MS = 1500;
/** Seconds skipped at the start so the lyrics line up with the story. */
const SONG_OFFSET_S = 15;

function setPressed(toggle: HTMLElement, playing: boolean): void {
  toggle.setAttribute('aria-pressed', String(playing));
  const label = playing ? toggle.dataset.labelPause : toggle.dataset.labelPlay;
  if (label) toggle.setAttribute('aria-label', label);
}

/** Plays with a fade in. If the browser blocks it (no tap yet), it plays on the first tap. */
function fadeIn(sound: Howl): void {
  sound.volume(0);
  sound.play();
  sound.fade(0, VOLUME, FADE_MS);
  sound.once('playerror', () => sound.once('unlock', () => fadeIn(sound)));
}

function fadeOut(sound: Howl): void {
  sound.fade(sound.volume(), 0, FADE_MS / 3);
  sound.once('fade', () => sound.pause());
}

/**
 * Background song with a play/pause button. It starts with the story unless the visitor
 * already paused it; the button works at any moment. Howler loads on demand and streams.
 */
export async function mountMusic(): Promise<void> {
  const toggle = document.querySelector<HTMLElement>('[data-music-toggle]');
  const src = toggle?.dataset.src;
  if (!toggle || !src) return;

  const { Howl } = await import('howler');
  const sound = new Howl({ src: [src], loop: true, html5: true, volume: 0 });
  // Only the first play jumps ahead; resuming after a pause and later loops keep their place.
  sound.once('play', () => sound.seek(SONG_OFFSET_S));
  let wanted = false;
  let pausedByVisitor = false;

  const play = (): void => {
    wanted = true;
    setPressed(toggle, true);
    if (!sound.playing()) fadeIn(sound);
  };
  const pause = (): void => {
    wanted = false;
    setPressed(toggle, false);
    fadeOut(sound);
  };
  let storyStarts = 0;
  // Each time the story starts, the song starts with it (from the offset), so a replay keeps the
  // lyrics in step with the scenes. A visitor who paused it keeps it paused.
  const onStoryStart = (): void => {
    storyStarts += 1;
    if (pausedByVisitor) return;
    if (storyStarts > 1) sound.seek(SONG_OFFSET_S);
    if (!wanted) play();
  };

  toggle.addEventListener('click', () => {
    pausedByVisitor = wanted;
    if (wanted) pause();
    else play();
  });
  document.addEventListener(STORY_START_EVENT, onStoryStart);
  document.addEventListener(
    'astro:before-swap',
    () => {
      document.removeEventListener(STORY_START_EVENT, onStoryStart);
      sound.unload();
    },
    { once: true }
  );
  toggle.hidden = false;
  // The story may have started while Howler was still loading.
  if (document.querySelector('[data-nativity-story][data-started]'))
    onStoryStart();
}

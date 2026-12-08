/** Seconds of the 45 s story. Each scene fades in at `start` and out at `end` (the last one stays). */
export const SCENES = {
  star: { start: 0, end: 8 },
  kings: { start: 8, end: 13 },
  city: { start: 13, end: 19 },
  herod: { start: 19, end: 24 },
  road: { start: 24, end: 29 },
  meeting: { start: 29, end: 35 },
  gifts: { start: 35, end: 38.5 },
  gaze: { start: 38.5, end: 41 },
  aerial: { start: 41, end: 45 },
} as const;

export type SceneName = keyof typeof SCENES;

/** Isaiah 9:6 read in parts: [start, end] of each fragment, in order. Herod's scene stays silent. */
export const VERSE_WINDOWS: readonly (readonly [number, number])[] = [
  [0.6, 8],
  [8, 13],
  [13, 19],
  [24, 29],
  [29, 35],
  [35, 41],
  [41, 45],
];

export const CROSSFADE = 0.6;

// Drifting columns (design "B3"): every column scrolls forever, alternating up/down.
// `n` is the photo (public/images/hero/hero<n>-md.webp), `h` its height in px at full scale,
// `pos` the object-position that keeps the subject in frame.
export interface PhotoTile {
  n: number;
  h: number;
  pos: string;
}

export interface PhotoColumn {
  tiles: PhotoTile[];
  dir: 'up' | 'down';
  secs: number;
  offset: number;
}

/**
 * Pixel widths of the two files of each photo (`-sm` covers the tallest tile at 1x; `-md` is the
 * original for retina screens), for the `srcset` width descriptors.
 */
export const HERO_PHOTO_WIDTHS: Record<number, { sm: number; md: number }> = {
  1: { sm: 533, md: 900 },
  2: { sm: 300, md: 675 },
  3: { sm: 300, md: 675 },
  4: { sm: 300, md: 675 },
  5: { sm: 300, md: 675 },
  6: { sm: 711, md: 900 },
  7: { sm: 300, md: 506 },
  8: { sm: 711, md: 900 },
  10: { sm: 300, md: 675 },
};

/** Rendered width of a tile (`--colw` in Hero.astro) per breakpoint, so the browser picks a file. */
export const HERO_TILE_SIZES =
  '(min-width: 1024px) 290px, (min-width: 640px) 220px, 150px';

/** Tiles per column that are on screen at load (any viewport): those load eagerly, the rest lazily. */
export const HERO_ABOVE_THE_FOLD_TILES = 3;

export const HERO_PHOTO_COLUMNS: PhotoColumn[] = [
  {
    dir: 'up',
    secs: 80,
    offset: -60,
    tiles: [
      { n: 10, h: 340, pos: '50% 55%' },
      { n: 5, h: 280, pos: '50% 50%' },
      { n: 8, h: 360, pos: '50% 55%' },
      { n: 3, h: 300, pos: '50% 25%' },
      { n: 6, h: 320, pos: '40% 50%' },
    ],
  },
  {
    dir: 'down',
    secs: 95,
    offset: -260,
    tiles: [
      { n: 2, h: 300, pos: '50% 30%' },
      { n: 7, h: 360, pos: '50% 60%' },
      { n: 4, h: 280, pos: '50% 40%' },
      { n: 1, h: 340, pos: '50% 70%' },
      { n: 10, h: 300, pos: '50% 40%' },
    ],
  },
  {
    dir: 'up',
    secs: 70,
    offset: -120,
    tiles: [
      { n: 8, h: 360, pos: '50% 55%' },
      { n: 6, h: 300, pos: '40% 50%' },
      { n: 5, h: 320, pos: '50% 45%' },
      { n: 3, h: 280, pos: '50% 30%' },
      { n: 2, h: 340, pos: '50% 35%' },
    ],
  },
  {
    dir: 'down',
    secs: 88,
    offset: -340,
    tiles: [
      { n: 4, h: 280, pos: '50% 40%' },
      { n: 1, h: 340, pos: '50% 70%' },
      { n: 7, h: 300, pos: '50% 60%' },
      { n: 10, h: 360, pos: '50% 55%' },
      { n: 6, h: 300, pos: '40% 50%' },
    ],
  },
];

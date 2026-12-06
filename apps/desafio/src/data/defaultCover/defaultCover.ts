/** The summer pool photo the challenge shows when an edition has no cover of its own. */
export const DEFAULT_COVER = [480, 960, 1440].map((width) => ({
  url: `/images/pool-${width}.webp`,
  width,
  height: (width * 2) / 3,
}));

/** What "Hoy" shows: no edition ever ran, the last one ended, the next one is about to start or it runs. */
export type TodayView = 'none' | 'archived' | 'upcoming' | 'active';

interface TodayViewInput {
  edition: { archived: boolean } | null;
  devotionals: readonly { state: 'published' | 'next' }[];
}

/** Picks the view of "Hoy" from the public challenge. */
export function selectTodayView({
  edition,
  devotionals,
}: TodayViewInput): TodayView {
  if (!edition) return 'none';
  if (edition.archived) return 'archived';
  const released = devotionals.some((item) => item.state === 'published');
  return released ? 'active' : 'upcoming';
}

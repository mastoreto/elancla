import { cn } from '@ancla/utils';

/** The styles of the administration screen; the panels are built by scripts, so they live here. */
export const adminStyles = {
  tabs: cn('flex gap-1 overflow-x-auto rounded-full bg-challenge-ink/10 p-1'),
  tab: cn(
    'h-[38px] min-w-fit flex-1 shrink-0 rounded-full px-3 text-[13px] font-extrabold',
    'aria-selected:bg-challenge-paper focus-visible:outline-2 focus-visible:outline-challenge-ink'
  ),
  panel: cn('flex flex-col gap-3'),
  card: cn('flex flex-col gap-2 rounded-[22px] bg-white px-4 py-3.5'),
  cardTitle: cn(
    'flex items-center justify-between gap-3 text-[15px] font-extrabold'
  ),
  points: cn('shrink-0 tabular-nums'),
  meta: cn('text-[13px] leading-[1.45] text-challenge-bark'),
  days: cn('flex flex-wrap gap-1.5 pt-1'),
  day: cn(
    'rounded-full bg-challenge-sky-tint px-2.5 py-1 text-xs font-bold tabular-nums'
  ),
  summary: cn('cursor-pointer text-[13px] font-bold text-challenge-bark'),
  badge: cn(
    'rounded-full bg-challenge-sun-tint px-2.5 py-1 text-xs font-extrabold'
  ),
  empty: cn('px-1 py-4 text-center font-semibold text-challenge-bark'),
  actions: cn('flex items-center justify-between gap-3'),
  switchRow: cn('flex cursor-pointer items-center gap-3 text-[15px] font-bold'),
} satisfies Record<string, string>;

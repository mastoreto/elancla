import { cn } from '@ancla/utils';

/** The form parts every settings card shares (fields, buttons, notes and messages). */
export const formStyles = {
  form: cn('flex flex-col gap-3.5'),
  field: cn('flex flex-col gap-1.5'),
  label: cn('text-[13px] font-bold'),
  input: cn(
    'h-12 rounded-2xl border-[1.5px] border-challenge-ink/16 bg-challenge-paper px-4 text-[15px]',
    'focus-visible:outline-2 focus-visible:outline-challenge-ink'
  ),
  primary: cn(
    'flex h-[50px] items-center justify-center rounded-full bg-challenge-ink px-6 text-[15px] font-extrabold',
    'text-challenge-paper disabled:opacity-60',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-challenge-ink'
  ),
  secondary: cn(
    'flex h-10 shrink-0 items-center rounded-full border-[1.5px] border-challenge-ink/20 px-3.5',
    'text-[13px] font-extrabold disabled:opacity-60',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-challenge-ink'
  ),
  title: cn('text-[15px] font-bold'),
  note: cn('text-[13px] leading-[1.45] text-challenge-bark'),
  message: cn('text-[13px] font-semibold'),
  error: cn('text-[13px] font-semibold text-challenge-ember'),
  divider: cn('h-px bg-challenge-ink/8'),
} satisfies Record<string, string>;

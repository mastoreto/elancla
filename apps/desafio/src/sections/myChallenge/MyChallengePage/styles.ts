import { CHALLENGE_BUTTON } from '@ancla/site-ui/ChallengeWordmark';
import { cn } from '@ancla/utils';

/** The card look shared by every block of "Mi desafío". */
export const myChallengeCard = {
  container: cn(
    'flex flex-col gap-4 rounded-3xl bg-white/70 px-6 py-6 shadow-sm'
  ),
  title: cn('text-2xl font-bold'),
  text: cn('text-challenge-bark'),
  button: cn(CHALLENGE_BUTTON, 'self-start disabled:opacity-60'),
  secondaryButton: cn(
    'self-start rounded-full border-2 border-challenge-ink px-5 py-2.5 font-bold',
    'hover:bg-challenge-ink hover:text-challenge-paper disabled:opacity-60',
    'focus-visible:outline-2 focus-visible:outline-challenge-ember'
  ),
  field: cn('flex flex-col gap-1.5'),
  label: cn('text-sm font-bold'),
  input: cn(
    'rounded-2xl border-2 border-challenge-amber bg-challenge-paper px-4 py-3',
    'focus-visible:outline-2 focus-visible:outline-challenge-ember'
  ),
  googleBlock: cn('flex flex-col gap-3'),
  divider: cn('text-sm text-challenge-bark'),
  message: cn('font-semibold'),
  error: cn('font-semibold text-challenge-ember'),
};

import type { DayStatus } from '@ancla/contracts/challenges/dayStatus';
import type { DayRowState } from '../../components/DayRow';

interface DayRowStateInput {
  status: DayStatus;
  /** The day ends with questions of its own (a quiz day or an article with a quiz). */
  hasQuiz: boolean;
  /** `true` once the participant answered them. */
  answered: boolean;
}

/** How a day shows in the lists: a read day with its questions still open is "read", not "done". */
export function dayRowState({
  status,
  hasQuiz,
  answered,
}: DayRowStateInput): DayRowState {
  if (status === 'future') return 'locked';
  if (status !== 'read') return status;
  return hasQuiz && !answered ? 'read' : 'done';
}

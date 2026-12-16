import { useState } from 'react';
import { challengeApi } from '../../../../api';
import { useParticipant, useReminders } from '../../../../context';
import { hasActiveNotice, switchAllOff } from '../../../../utils/reminderList';

type DeleteOutcome = 'idle' | 'deleted' | 'failed';

interface DeleteData {
  busy: boolean;
  outcome: DeleteOutcome;
  /** Erases the participant with everything they did (Ley 18.331). */
  erase: () => Promise<void>;
}

export function useDeleteData(): DeleteData {
  const { reset } = useParticipant();
  const { prefs, update } = useReminders();
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<DeleteOutcome>('idle');

  async function erase(): Promise<void> {
    setBusy(true);
    try {
      await challengeApi.deleteMe();
      reset();
      // No more progress to remind about: turn every local reminder and notice off too.
      if (hasActiveNotice(prefs)) await update(switchAllOff(prefs));
      setOutcome('deleted');
    } catch {
      setOutcome('failed');
    } finally {
      setBusy(false);
    }
  }

  return { busy, outcome, erase };
}

import { useState } from 'react';
import { challengeApi } from '../../../../api';
import { useParticipant, useReminders } from '../../../../context';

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
      // No more progress to remind about: turn the local reminders off too.
      if (prefs?.enabled) await update({ ...prefs, enabled: false });
      setOutcome('deleted');
    } catch {
      setOutcome('failed');
    } finally {
      setBusy(false);
    }
  }

  return { busy, outcome, erase };
}

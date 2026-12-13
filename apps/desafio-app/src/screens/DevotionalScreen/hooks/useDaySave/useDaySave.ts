import { useState } from 'react';
import { useParticipant } from '../../../../context';

interface DaySave {
  isRead: boolean;
  saving: boolean;
  failed: boolean;
  /** Marks the day read (a quiz is marked by sending it). */
  save: () => Promise<boolean>;
}

/** Where a day stands for the participant, and how to save it (D-62: the API scores it). */
export function useDaySave(day: number): DaySave {
  const { progress, markRead } = useParticipant();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const entry = progress?.entries.find((item) => item.day === day);

  async function save(): Promise<boolean> {
    setSaving(true);
    setFailed(false);
    try {
      await markRead(day);
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    isRead: Boolean(entry),
    saving,
    failed,
    save,
  };
}

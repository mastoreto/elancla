import { useState } from 'react';
import { useParticipant } from '../../../../context';

interface DaySave {
  isRead: boolean;
  /** The answers saved for the day's quiz, or `null` when it was not answered. */
  savedAnswers: readonly number[] | null;
  saving: boolean;
  failed: boolean;
  /** Marks the day read, with the quiz answers when it has a quiz. */
  save: (quizAnswers?: number[]) => Promise<boolean>;
}

/** Where a day stands for the participant, and how to save it (D-62: the API scores it). */
export function useDaySave(day: number): DaySave {
  const { progress, markRead } = useParticipant();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const entry = progress?.entries.find((item) => item.day === day);

  async function save(quizAnswers?: number[]): Promise<boolean> {
    setSaving(true);
    setFailed(false);
    try {
      await markRead(day, quizAnswers);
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
    savedAnswers: entry?.quizAnswers ?? null,
    saving,
    failed,
    save,
  };
}

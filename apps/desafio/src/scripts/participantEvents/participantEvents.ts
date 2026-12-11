/** Fired after a sign-in or an erasure, so the other blocks of the page reload what they show. */
export const PARTICIPANT_CHANGED_EVENT = 'challenge:participant-changed';

export function announceParticipantChanged(): void {
  window.dispatchEvent(new Event(PARTICIPANT_CHANGED_EVENT));
}

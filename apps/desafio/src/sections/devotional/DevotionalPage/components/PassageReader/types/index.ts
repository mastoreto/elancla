/** Window event the island sends so the "mark as read" button can follow the reading. */
export const PASSAGE_READING_EVENT = 'passage-reading';

/**
 * - `loading`: the text is being fetched.
 * - `reading`: the text is on screen; the participant has not finished it yet.
 * - `done`: the end was seen and the minimum time went by.
 * - `unavailable`: the text can't be shown (unlicensed, offline...): nobody gets blocked.
 */
export type PassageReadingState =
  | 'loading'
  | 'reading'
  | 'done'
  | 'unavailable';

export interface PassageReadingDetail {
  state: PassageReadingState;
}

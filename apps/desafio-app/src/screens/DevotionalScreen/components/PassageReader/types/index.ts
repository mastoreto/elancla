/**
 * - `loading`: the text is being fetched.
 * - `reading`: the text is on screen; the participant has not finished it yet.
 * - `done`: the end was seen and the minimum time went by.
 * - `unavailable`: the text can't be shown (no key, unlicensed, offline...): nobody gets blocked.
 */
export type PassageReadingState =
  | 'loading'
  | 'reading'
  | 'done'
  | 'unavailable';

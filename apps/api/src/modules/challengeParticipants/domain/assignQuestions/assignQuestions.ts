import { QUIZ_QUESTIONS_PER_ATTEMPT } from "@ancla/contracts";

/** An approved question of the day's bank, as assignment sees it. */
export interface AssignableQuestion {
  id: string;
  level: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string | null;
  /** Times it was handed out: the less, the sooner it is picked. */
  timesServed: number;
}

export type RandomSource = () => number;

/** Fisher-Yates on a copy, so equally served questions come out in a random order. */
function shuffled<T>(items: readonly T[], random: RandomSource): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other] as T, copy[index] as T];
  }
  return copy;
}

/**
 * Picks the questions of a quiz from the day's approved bank (plan 1.14).
 * - The target `level` first; when it lacks `count`, the nearest level fills in (distance 1 before
 *   2; at the same distance the lower, easier level goes first).
 * - Inside a level, the least served question first: repetition between people stays even.
 *   Ties are broken at random (`random` is injectable for tests).
 * The quiz comes out from the easiest to the hardest question, and in the order of `candidates`
 * inside a level (so an author's quiz keeps the order it was written in). With fewer than `count` approved
 * questions in the whole bank, all of them are returned.
 */
export function assignQuestions(input: {
  candidates: readonly AssignableQuestion[];
  level: number;
  count?: number;
  random?: RandomSource;
}): AssignableQuestion[] {
  const { candidates, level } = input;
  const count = input.count ?? QUIZ_QUESTIONS_PER_ATTEMPT;
  const random = input.random ?? Math.random;
  const position = new Map(candidates.map((item, index) => [item.id, index]));
  const ranked = shuffled(candidates, random).sort(
    (a, b) =>
      Math.abs(a.level - level) - Math.abs(b.level - level) ||
      a.level - b.level ||
      a.timesServed - b.timesServed,
  );
  // Array.prototype.sort is stable: the shuffle only decides ties.
  return ranked
    .slice(0, count)
    .sort(
      (a, b) =>
        a.level - b.level ||
        (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0),
    );
}

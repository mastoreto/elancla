/** An open question as the quiz deals it. */
export interface DealableOpenQuestion {
  id: string;
  prompt: string;
  reference: string;
  timesServed: number;
}

/**
 * The open question a participant gets: the least served one, so repetition stays even between
 * people; ties are broken at random (`random` is injectable for tests). `null` without candidates.
 */
export function pickOpenQuestion<Question extends DealableOpenQuestion>(
  candidates: readonly Question[],
  random: () => number = Math.random,
): Question | null {
  const least = Math.min(...candidates.map((question) => question.timesServed));
  const tied = candidates.filter((question) => question.timesServed === least);
  return tied[Math.floor(random() * tied.length)] ?? null;
}

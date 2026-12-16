import type { ChallengeQuestionLevel } from "@ancla/contracts";

/** Everything a generator needs to write the questions of one level of one day. */
export interface QuestionRequest {
  /** Id of the request inside a batch file; see `questionRequestId`. */
  customId: string;
  devotionalId: string;
  locale: string;
  level: ChallengeQuestionLevel;
  /** How many questions to write. */
  count: number;
  /** The passage as the preacher cites it ("Efesios 1:3-14"). */
  passageReference: string;
  /** The passage, one verse per line as "chapter:verse text". */
  passageText: string;
  /** The Bible version of `passageText`, as the model reads it ("Nueva Versión Internacional (NVI)"). */
  passageVersion: string;
  devotionalTitle: string;
  /** The devotional body as plain text. */
  devotionalText: string;
  /** Prompts the bank already has for the day: the model must not repeat them. */
  existingPrompts: readonly string[];
  /** The church's own guide for its questions; empty for the fixed rules alone. */
  guide: string;
}

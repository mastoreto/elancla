import type { BibleVersion } from "@ancla/content";
import type { SermonPassage } from "@ancla/contracts";
import { getApiEnv } from "../../../core/env";
import { passageText } from "../passageText";
import { youVersionPassageText } from "../youVersionPassageText";

/** The version the AI questions are written from, chosen by the church (NVI over RV1909). */
const QUESTION_BIBLE_VERSION: BibleVersion = "NVI";

export interface QuestionPassage {
  /** One verse per line as "chapter:verse text"; empty when the version lacks the passage. */
  text: string;
  /** The version's name as the model should read it. */
  versionName: string;
}

/**
 * The passage the question generator reads: the NVI from YouVersion when the server has its App
 * Key; without it (local, tests, e2e) the RV1909 stored in the database.
 */
export async function questionPassageText(
  passage: SermonPassage,
  appKey: string = getApiEnv().YOUVERSION_APP_KEY,
): Promise<QuestionPassage> {
  if (!appKey) {
    return {
      text: await passageText(passage),
      versionName: "Reina-Valera 1909",
    };
  }
  return {
    text: await youVersionPassageText(passage, {
      appKey,
      version: QUESTION_BIBLE_VERSION,
    }),
    versionName: "Nueva Versión Internacional (NVI)",
  };
}

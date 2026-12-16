import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengeOpenQuestionsApiClient } from "@/lib/api/createServerChallengeOpenQuestionsApiClient";
import { createServerChallengeQuestionsApiClient } from "@/lib/api/createServerChallengeQuestionsApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { loadChallengeSite } from "../../lib/loadChallengeSite";
import { loadDevotionals } from "../../lib/loadDevotionals";
import { loadDevotional } from "../lib/loadDevotional";
import { loadDevotionalAuthors } from "../lib/loadDevotionalAuthors";
import { linkableArticles } from "../utils/linkableArticles";
import { DevotionalForm } from "./components/devotional-form";
import { loadDevotionalStatus } from "./lib/loadDevotionalStatus";
import { loadEditionRepetition } from "./lib/loadEditionRepetition";
import { loadOpenQuestions } from "./lib/loadOpenQuestions";
import { loadQuestionBank } from "./lib/loadQuestionBank";

interface EditDevotionalPageProps {
  params: Promise<{ id: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function EditDevotionalPage({ params }: EditDevotionalPageProps) {
  const { id } = await params;
  const api = await createServerApiClient();
  const challenges = await createServerChallengesApiClient();
  const questionsApi = await createServerChallengeQuestionsApiClient();
  const openQuestionsApi = await createServerChallengeOpenQuestionsApiClient();
  const [status, devotional, site, authors, questions, openQuestions] = await Promise.all([
    loadDevotionalStatus(api, id),
    loadDevotional(challenges, id),
    loadChallengeSite(api),
    loadDevotionalAuthors(api),
    loadQuestionBank(questionsApi, id),
    loadOpenQuestions(openQuestionsApi, id),
  ]);
  const [siblings, repetition] = await Promise.all([
    loadDevotionals(challenges, devotional.editionId),
    loadEditionRepetition(questionsApi, devotional.editionId, id),
  ]);
  return (
    <DevotionalForm
      articles={linkableArticles(siblings)}
      authors={authors}
      devotional={devotional}
      openQuestions={openQuestions}
      questions={questions}
      repetition={repetition}
      site={site}
      status={status}
    />
  );
}

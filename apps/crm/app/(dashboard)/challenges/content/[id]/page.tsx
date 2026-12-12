import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengeQuestionsApiClient } from "@/lib/api/createServerChallengeQuestionsApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { loadChallengeSite } from "../../lib/loadChallengeSite";
import { loadDevotionals } from "../../lib/loadDevotionals";
import { loadDevotional } from "../lib/loadDevotional";
import { loadDevotionalAuthors } from "../lib/loadDevotionalAuthors";
import { linkableArticles } from "../utils/linkableArticles";
import { DevotionalForm } from "./components/devotional-form";
import { loadDevotionalStatus } from "./lib/loadDevotionalStatus";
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
  const [status, devotional, site, authors, questions] = await Promise.all([
    loadDevotionalStatus(api, id),
    loadDevotional(challenges, id),
    loadChallengeSite(api),
    loadDevotionalAuthors(api),
    loadQuestionBank(questionsApi, id),
  ]);
  const siblings = await loadDevotionals(challenges, devotional.editionId);
  return (
    <DevotionalForm
      articles={linkableArticles(siblings)}
      authors={authors}
      devotional={devotional}
      questions={questions}
      site={site}
      status={status}
    />
  );
}

import { notFound } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengeQuestionsApiClient } from "@/lib/api/createServerChallengeQuestionsApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { loadChallengeSite } from "../../lib/loadChallengeSite";
import { loadEditionQuestions } from "../../lib/loadEditionQuestions";
import { loadEditions } from "../../lib/loadEditions";
import { EditionForm } from "../components/edition-form";

interface EditEditionPageProps {
  params: Promise<{ id: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function EditEditionPage({ params }: EditEditionPageProps) {
  const { id } = await params;
  const [editions, site] = await Promise.all([
    createServerChallengesApiClient().then(loadEditions),
    createServerApiClient().then(loadChallengeSite),
  ]);
  const edition = editions.find((candidate) => candidate.id === id);
  if (!edition) notFound();
  const questions = await loadEditionQuestions(await createServerChallengeQuestionsApiClient(), id);
  return <EditionForm edition={edition} key={edition.id} questions={questions} site={site} />;
}

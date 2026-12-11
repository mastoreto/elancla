import { notFound } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { loadChallengeSite } from "../../lib/loadChallengeSite";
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
  return <EditionForm edition={edition} key={edition.id} site={site} />;
}

import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { loadChallengeSite } from "../lib/loadChallengeSite";
import { loadDevotionalAuthors } from "../lib/loadDevotionalAuthors";
import { loadDevotionals } from "../lib/loadDevotionals";
import { loadEditions } from "../lib/loadEditions";
import { pickEdition } from "../utils/pickEdition";
import { ContentPageContent } from "./components/content-page-content";

interface ContentPageProps {
  searchParams: Promise<{ edicion?: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function ContentPage({ searchParams }: ContentPageProps) {
  const challenges = await createServerChallengesApiClient();
  const api = await createServerApiClient();
  const [editions, site, authors, params] = await Promise.all([
    loadEditions(challenges),
    loadChallengeSite(api),
    loadDevotionalAuthors(api),
    searchParams,
  ]);
  const selected = pickEdition(editions, params.edicion, new Date().getFullYear());
  const devotionals = selected ? await loadDevotionals(challenges, selected.id) : [];

  return (
    <ContentPageContent
      authors={authors}
      devotionals={devotionals}
      editions={editions}
      selected={selected}
      site={site}
    />
  );
}

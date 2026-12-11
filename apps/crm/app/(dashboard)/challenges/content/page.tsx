import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { loadChallengeSite } from "../lib/loadChallengeSite";
import { loadDevotionals } from "../lib/loadDevotionals";
import { loadEditions } from "../lib/loadEditions";
import { pickEdition } from "../utils/pickEdition";
import { ContentPageContent } from "./components/content-page-content";
import { loadChallengeSiteUrl } from "./lib/loadChallengeSiteUrl";

interface ContentPageProps {
  searchParams: Promise<{ edicion?: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function ContentPage({ searchParams }: ContentPageProps) {
  const challenges = await createServerChallengesApiClient();
  const api = await createServerApiClient();
  const [editions, site, siteUrl, params] = await Promise.all([
    loadEditions(challenges),
    loadChallengeSite(api),
    loadChallengeSiteUrl(api),
    searchParams,
  ]);
  const now = new Date();
  const selected = pickEdition(editions, params.edicion, now.getFullYear());
  const devotionals = selected ? await loadDevotionals(challenges, selected.id) : [];

  return (
    <ContentPageContent
      devotionals={devotionals}
      editions={editions}
      now={now.toISOString()}
      selected={selected}
      site={site}
      siteUrl={siteUrl}
    />
  );
}

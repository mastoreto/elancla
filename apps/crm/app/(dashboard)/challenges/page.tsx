import { PERMISSIONS } from "@ancla/contracts";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
import { SummaryPageContent } from "./components/summary-page-content";
import { loadChallengeSite } from "./lib/loadChallengeSite";
import { loadChallengeStats } from "./lib/loadChallengeStats";
import { loadDevotionals } from "./lib/loadDevotionals";
import { loadEditions } from "./lib/loadEditions";
import { pickEdition } from "./utils/pickEdition";
import { summarizeContent, upcomingContent } from "./utils/summarizeContent";

const UPCOMING_LOADED = 5;

interface ChallengesPageProps {
  searchParams: Promise<{ edicion?: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function ChallengesPage({ searchParams }: ChallengesPageProps) {
  const challenges = await createServerChallengesApiClient();
  const [editions, site, access, params] = await Promise.all([
    loadEditions(challenges),
    createServerApiClient().then(loadChallengeSite),
    getAccess(),
    searchParams,
  ]);
  const now = new Date();
  const selected = pickEdition(editions, params.edicion, now.getFullYear());
  const [devotionals, stats] = selected
    ? await Promise.all([
        loadDevotionals(challenges, selected.id),
        loadChallengeStats(challenges, selected.id),
      ])
    : [[], null];

  return (
    <SummaryPageContent
      canCreate={Boolean(access && can(access, PERMISSIONS.challenges.create))}
      canEdit={Boolean(access && can(access, PERMISSIONS.challenges.edit))}
      editions={editions}
      selected={selected}
      site={site}
      stats={stats}
      summary={summarizeContent(devotionals, now)}
      upcoming={upcomingContent(devotionals, now, UPCOMING_LOADED)}
    />
  );
}

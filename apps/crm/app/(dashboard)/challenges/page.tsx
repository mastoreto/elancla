import { PERMISSIONS } from "@ancla/contracts";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengeQuestionsApiClient } from "@/lib/api/createServerChallengeQuestionsApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
import { SummaryPageContent } from "./components/summary-page-content";
import { loadChallengeRanking } from "./lib/loadChallengeRanking";
import { loadChallengeSite } from "./lib/loadChallengeSite";
import { loadChallengeStats } from "./lib/loadChallengeStats";
import { loadDevotionals } from "./lib/loadDevotionals";
import { loadEditions } from "./lib/loadEditions";
import { loadFlaggedAttempts } from "./lib/loadFlaggedAttempts";
import { loadHardQuestions } from "./lib/loadHardQuestions";
import { parseRankingWeek } from "./utils/parseRankingWeek";
import { pickEdition } from "./utils/pickEdition";
import { summarizeContent, upcomingContent } from "./utils/summarizeContent";

const UPCOMING_LOADED = 5;

interface ChallengesPageProps {
  searchParams: Promise<{ edicion?: string; semana?: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function ChallengesPage({ searchParams }: ChallengesPageProps) {
  const challenges = await createServerChallengesApiClient();
  const questionsApi = await createServerChallengeQuestionsApiClient();
  const [editions, site, access, params] = await Promise.all([
    loadEditions(challenges),
    createServerApiClient().then(loadChallengeSite),
    getAccess(),
    searchParams,
  ]);
  const now = new Date();
  const selected = pickEdition(editions, params.edicion, now.getFullYear());
  // The ranking lists people by name or email and every read is audited (D-62): only for who may.
  const canViewRanking = Boolean(access && can(access, PERMISSIONS.challengeParticipants.view));
  const [devotionals, stats, ranking, hardest, flagged] = selected
    ? await Promise.all([
        loadDevotionals(challenges, selected.id),
        loadChallengeStats(challenges, selected.id),
        canViewRanking
          ? loadChallengeRanking(challenges, {
              editionId: selected.id,
              week: parseRankingWeek(params.semana),
            })
          : null,
        loadHardQuestions(questionsApi, selected.id),
        canViewRanking ? loadFlaggedAttempts(challenges, selected.id) : null,
      ])
    : [[], null, null, null, null];

  return (
    <SummaryPageContent
      canCreate={Boolean(access && can(access, PERMISSIONS.challenges.create))}
      canEdit={Boolean(access && can(access, PERMISSIONS.challenges.edit))}
      canViewRanking={canViewRanking}
      editions={editions}
      flagged={flagged}
      hardest={hardest}
      ranking={ranking}
      selected={selected}
      site={site}
      stats={stats}
      summary={summarizeContent(devotionals, now)}
      upcoming={upcomingContent(devotionals, now, UPCOMING_LOADED)}
    />
  );
}

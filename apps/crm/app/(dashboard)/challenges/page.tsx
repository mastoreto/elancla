import { type ChallengeEditionDto, PERMISSIONS } from "@ancla/contracts";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
import { ChallengesPageContent } from "./components/challenges-page-content";
import { loadChallengeSite } from "./lib/loadChallengeSite";
import { loadChallengeStats } from "./lib/loadChallengeStats";
import { loadDevotionalAuthors } from "./lib/loadDevotionalAuthors";
import { loadEditions } from "./lib/loadEditions";
import { loadParticipants } from "./lib/loadParticipants";
import { parseChallengeTab } from "./utils/challengeTab";

interface ChallengesPageProps {
  searchParams: Promise<{ edition?: string; tab?: string }>;
}

/** The asked edition, else the active one, else the latest. */
function pickEdition(
  editions: readonly ChallengeEditionDto[],
  requested: string | undefined,
): ChallengeEditionDto | null {
  return (
    editions.find((edition) => edition.id === requested) ??
    editions.find((edition) => edition.isActive) ??
    editions[0] ??
    null
  );
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function ChallengesPage({ searchParams }: ChallengesPageProps) {
  const challenges = await createServerChallengesApiClient();
  const api = await createServerApiClient();
  const [editions, site, authors] = await Promise.all([
    loadEditions(challenges),
    loadChallengeSite(api),
    loadDevotionalAuthors(api),
  ]);
  const params = await searchParams;
  const selected = pickEdition(editions, params.edition);
  const tab = parseChallengeTab(params.tab);
  const access = await getAccess();
  const canViewParticipants = Boolean(
    access && can(access, PERMISSIONS.challengeParticipants.view),
  );
  // Only the open tab is loaded: listing the participants is audited (D-62).
  const [devotionals, participants, stats] = await Promise.all([
    selected && tab === "lecturas"
      ? challenges.challenges.devotionals.$get({ query: { editionId: selected.id } })
      : null,
    selected && tab === "participantes" && canViewParticipants
      ? loadParticipants(challenges, selected.id)
      : [],
    selected && tab === "estadisticas" ? loadChallengeStats(challenges, selected.id) : null,
  ]);
  const items = devotionals?.ok ? (await devotionals.json()).items : [];

  return (
    <ChallengesPageContent
      authors={authors}
      canViewParticipants={canViewParticipants}
      devotionals={items}
      editions={editions}
      participants={participants}
      selected={selected}
      site={site}
      stats={stats}
      tab={tab}
    />
  );
}

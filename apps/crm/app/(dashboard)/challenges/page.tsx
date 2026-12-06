import type { ChallengeEditionDto } from "@ancla/contracts";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { ChallengesPageContent } from "./components/challenges-page-content";
import { loadChallengeSite } from "./lib/loadChallengeSite";
import { loadDevotionalAuthors } from "./lib/loadDevotionalAuthors";
import { loadEditions } from "./lib/loadEditions";

interface ChallengesPageProps {
  searchParams: Promise<{ edition?: string }>;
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
  const selected = pickEdition(editions, (await searchParams).edition);
  const devotionals = selected
    ? await challenges.challenges.devotionals.$get({ query: { editionId: selected.id } })
    : null;
  const items = devotionals?.ok ? (await devotionals.json()).items : [];

  return (
    <ChallengesPageContent
      authors={authors}
      devotionals={items}
      editions={editions}
      selected={selected}
      site={site}
    />
  );
}

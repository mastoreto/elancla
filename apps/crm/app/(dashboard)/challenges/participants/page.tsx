import { PERMISSIONS } from "@ancla/contracts";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
import { loadEditions } from "../lib/loadEditions";
import { pickEdition } from "../utils/pickEdition";
import { ParticipantsPageContent } from "./components/participants-page-content";
import { loadParticipants } from "./lib/loadParticipants";

interface ParticipantsPageProps {
  searchParams: Promise<{ edicion?: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function ParticipantsPage({ searchParams }: ParticipantsPageProps) {
  const challenges = await createServerChallengesApiClient();
  const [editions, access, params] = await Promise.all([
    loadEditions(challenges),
    getAccess(),
    searchParams,
  ]);
  const selected = pickEdition(editions, params.edicion, new Date().getFullYear());
  // Listing the participants is audited (D-62): only for who may see them.
  const canView = Boolean(access && can(access, PERMISSIONS.challengeParticipants.view));
  const participants = selected && canView ? await loadParticipants(challenges, selected.id) : [];

  return (
    <ParticipantsPageContent editions={editions} participants={participants} selected={selected} />
  );
}

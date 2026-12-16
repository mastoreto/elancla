import { PERMISSIONS } from "@ancla/contracts";
import { createServerChallengeOpenQuestionsApiClient } from "@/lib/api/createServerChallengeOpenQuestionsApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
import { loadEditions } from "../lib/loadEditions";
import { pickEdition } from "../utils/pickEdition";
import { OpenQuestionsPageContent } from "./components/open-questions-page-content";
import { loadOpenAnswers } from "./lib/loadOpenAnswers";
import { loadOpenQuestionsSettings } from "./lib/loadOpenQuestionsSettings";

interface OpenQuestionsPageProps {
  searchParams: Promise<{ edicion?: string; pendientes?: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function OpenQuestionsPage({ searchParams }: OpenQuestionsPageProps) {
  const challenges = await createServerChallengesApiClient();
  const api = await createServerChallengeOpenQuestionsApiClient();
  const [editions, access, params] = await Promise.all([
    loadEditions(challenges),
    getAccess(),
    searchParams,
  ]);
  const edition = pickEdition(editions, params.edicion, new Date().getFullYear());
  const pendingOnly = params.pendientes === "1";
  const [enabled, answers] = await Promise.all([
    loadOpenQuestionsSettings(api),
    edition ? loadOpenAnswers(api, edition.id, pendingOnly) : [],
  ]);
  return (
    <OpenQuestionsPageContent
      answers={answers}
      canEdit={Boolean(access && can(access, PERMISSIONS.challenges.edit))}
      edition={edition}
      enabled={enabled}
      pendingOnly={pendingOnly}
    />
  );
}

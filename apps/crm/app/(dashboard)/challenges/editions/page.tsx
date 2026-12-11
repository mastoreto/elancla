import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";
import { loadChallengeSite } from "../lib/loadChallengeSite";
import { loadEditions } from "../lib/loadEditions";
import { EditionsPageContent } from "./components/editions-page-content";

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function EditionsPage() {
  const [editions, site] = await Promise.all([
    createServerChallengesApiClient().then(loadEditions),
    createServerApiClient().then(loadChallengeSite),
  ]);
  return <EditionsPageContent defaultLocale={site.defaultLocale} editions={editions} />;
}

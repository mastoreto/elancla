import { createServerChallengeChurchesApiClient } from "@/lib/api/createServerChallengeChurchesApiClient";
import { ChurchesPageContent } from "./components/churches-page-content";
import { loadChurches } from "./lib/loadChurches";

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function ChurchesPage() {
  const api = await createServerChallengeChurchesApiClient();
  const churches = await loadChurches(api);
  return <ChurchesPageContent churches={churches} />;
}

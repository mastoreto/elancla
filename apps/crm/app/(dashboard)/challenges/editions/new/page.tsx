import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { loadChallengeSite } from "../../lib/loadChallengeSite";
import { EditionForm } from "../components/edition-form";

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function NewEditionPage() {
  const site = await loadChallengeSite(await createServerApiClient());
  return <EditionForm edition={null} site={site} />;
}

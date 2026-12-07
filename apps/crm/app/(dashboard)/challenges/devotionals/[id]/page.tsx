import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { loadChallengeSite } from "../../lib/loadChallengeSite";
import { loadDevotionalAuthors } from "../../lib/loadDevotionalAuthors";
import { DevotionalForm } from "./components/devotional-form";
import { loadDevotionalStatus } from "./lib/loadDevotionalStatus";

interface EditDevotionalPageProps {
  params: Promise<{ id: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function EditDevotionalPage({ params }: EditDevotionalPageProps) {
  const { id } = await params;
  const api = await createServerApiClient();
  const [status, site, authors] = await Promise.all([
    loadDevotionalStatus(api, id),
    loadChallengeSite(api),
    loadDevotionalAuthors(api),
  ]);
  return <DevotionalForm authors={authors} devotionalId={id} site={site} status={status} />;
}

import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerSermonsApiClient } from "@/lib/api/createServerSermonsApiClient";
// ponytail: shared with the people, pages, blog and sermons screens; it moves to `lib` if a sixth needs it.
import { loadSiteLocales } from "../../website/people/lib/loadSiteLocales";
import { SermonForm } from "./components/sermon-form";
import { loadSermonFormOptions } from "./lib/loadSermonFormOptions";
import { loadSermonPlatform } from "./lib/loadSermonPlatform";
import { loadSermonStatus } from "./lib/loadSermonStatus";

interface EditSermonProps {
  params: Promise<{ id: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function EditSermonPage({ params }: EditSermonProps) {
  const { id } = await params;
  const api = await createServerApiClient();
  const sermons = await createServerSermonsApiClient();
  const [status, site] = await Promise.all([loadSermonStatus(api, id), loadSiteLocales(api)]);
  const options = await loadSermonFormOptions({ api, sermons, defaultLocale: site.defaultLocale });
  const platform = await loadSermonPlatform(sermons, id);
  return (
    <SermonForm options={options} platform={platform} sermonId={id} site={site} status={status} />
  );
}

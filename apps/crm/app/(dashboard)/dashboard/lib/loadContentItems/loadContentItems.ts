import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerPodcastsApiClient } from "@/lib/api/createServerPodcastsApiClient";
import { createServerSermonsApiClient } from "@/lib/api/createServerSermonsApiClient";
import type { EditorialItem } from "../../utils/countByState";

export type ContentKind = "blog" | "sermons" | "podcasts";

// ponytail: counts from the full CRM lists, fine for a church's volume; add a count endpoint if
// the summary gets slow.
const REQUESTS = {
  blog: async () => (await createServerApiClient()).content.posts.$get(),
  sermons: async () => (await createServerSermonsApiClient()).content.sermons.$get(),
  podcasts: async () =>
    (await createServerPodcastsApiClient()).content.podcasts.episodes.$get({
      query: {},
    }),
};

/** `null` when it cannot be read: the summary must never break because of one card. */
export async function loadContentItems(kind: ContentKind): Promise<EditorialItem[] | null> {
  try {
    const response = await REQUESTS[kind]();
    return response.ok ? (await response.json()).items : null;
  } catch {
    return null;
  }
}

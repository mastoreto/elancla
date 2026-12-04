import type { ServerApiClient } from "@/lib/api/createInProcessApiClient";
import type { LivePostOption } from "../../types";

const LIVE_STATE = "published";
const UNTITLED_POST = "Sin título";

/**
 * The blog posts an issue can highlight: the ones with a published version. A role that cannot
 * read the posts gets an empty list rather than a broken page.
 */
export async function loadLivePosts(api: ServerApiClient): Promise<LivePostOption[]> {
  const response = await api.content.posts.$get();
  if (!response.ok) return [];
  const { items } = await response.json();
  return items
    .filter((post) => post.live?.state === LIVE_STATE)
    .map((post) => ({ id: post.id, title: post.title ?? UNTITLED_POST }));
}

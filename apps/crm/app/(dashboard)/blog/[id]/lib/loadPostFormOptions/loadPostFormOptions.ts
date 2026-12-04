import type { ServerApiClient } from "@/lib/api/createInProcessApiClient";
import type { PostFormOptions } from "../../types";

const NO_POST_OPTIONS = {
  authors: [],
  creatorAuthorId: null,
  authorLocked: false,
  relatable: [],
};

/**
 * What the post's selects offer. A role that cannot read one of the lists gets that select empty
 * rather than a broken page.
 */
export async function loadPostFormOptions(
  api: ServerApiClient,
  { postId }: { postId: string },
): Promise<PostFormOptions> {
  const [own, categories, series] = await Promise.all([
    api.content.posts[":id"].options.$get({ param: { id: postId } }),
    api.content.categories.$get(),
    api.content.series.$get(),
  ]);
  return {
    ...(own.ok ? await own.json() : NO_POST_OPTIONS),
    categories: categories.ok ? (await categories.json()).items : [],
    series: series.ok ? (await series.json()).items : [],
  };
}

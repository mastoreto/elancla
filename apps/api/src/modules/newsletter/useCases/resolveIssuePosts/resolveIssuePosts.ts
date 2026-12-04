import type { NewsletterIssuePost } from "@ancla/emails";
import { urlDate } from "../../../blog";
import { categoryRefOf, toPublicCover } from "../../../public/mappers";
import type { BlogCorpus } from "../../../public/useCases/loadBlogCorpus";
import { type buildNewsletterLinks, PostNotLiveError } from "../../domain";

type Links = ReturnType<typeof buildNewsletterLinks>;

/**
 * The posts of an issue as cards, in the order the editor set and in the language of the corpus.
 * A post that is not live in it (paused, scheduled, deleted, or without text) blocks the issue
 * (422 `post_not_live`): the email would link to nothing.
 */
export function resolveIssuePosts(
  corpus: BlogCorpus,
  postIds: readonly string[],
  links: Links,
): NewsletterIssuePost[] {
  const live = new Map(
    corpus.entries
      .filter((entry) => entry.visible)
      .map((entry) => [entry.postId, entry] as const),
  );
  return postIds.map((postId) => {
    const entry = live.get(postId);
    if (!entry) throw new PostNotLiveError();
    const cover = toPublicCover(entry.snapshot.cover, corpus.ctx);
    return {
      title: entry.translation.title,
      excerpt: entry.translation.excerpt,
      url: links.postUrl({
        urlDate: urlDate(entry.firstLiveAt, corpus.ctx.timeZone),
        slug: entry.translation.slug,
      }),
      imageUrl: cover?.kind === "photo" ? cover.image.url : null,
      kicker: categoryRefOf(entry.snapshot.categoryId, corpus.ctx).name || null,
    };
  });
}

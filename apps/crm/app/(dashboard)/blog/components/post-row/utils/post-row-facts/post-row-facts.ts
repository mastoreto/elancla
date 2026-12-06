import type { PostListItemDto } from "@ancla/contracts";

/** `YYYY-MM-DD`: what `formatShortDate` reads of an ISO datetime. */
const ISO_DATE_LENGTH = 10;

export interface PostRowFacts {
  /** Number of the latest revision (the one being edited, else the live one); null before the first draft. */
  revision: number | null;
  /** `YYYY-MM-DD` the live revision went out, if it did. */
  publishedOn: string | undefined;
  /** Live and showing on the site: it can be paused. */
  canPause: boolean;
  /**
   * Paused with nothing in progress. Resuming is publishing again, so with a newer revision
   * in progress it would publish that one instead: the editor is the place for that.
   */
  canResume: boolean;
  /** Never went live: the API refuses to delete a published or paused post (`post_live`). */
  canDelete: boolean;
}

/** What a row of the posts table shows and allows, from the list item alone. */
export function postRowFacts({ live, working }: PostListItemDto): PostRowFacts {
  return {
    revision: (working ?? live)?.number ?? null,
    publishedOn: live?.publishedAt?.slice(0, ISO_DATE_LENGTH),
    canPause: live?.state === "published",
    canResume: live?.state === "paused" && working === null,
    canDelete: live === null,
  };
}

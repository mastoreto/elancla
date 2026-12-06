import type { BlogPostDraftSnapshot, PostListDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import {
  listCurrentRevisionRows,
  type RevisionRow,
  seesEveryPost,
} from "../../../editorial";
import {
  findAuthorNames,
  findCategoryNames,
  findOrganizationBlogConfig,
  findPublicSiteUrl,
  listPostRows,
  sumPostViews,
} from "../../data";
import { isVisible, postPublicUrl, viewsWindowStart } from "../../domain";
import { toPostListItemDto } from "../../mappers";

const LIVE_STATES = ["PUBLISHED", "PAUSED"];

const snapshotOf = (row: RevisionRow): BlogPostDraftSnapshot =>
  row.snapshot as unknown as BlogPostDraftSnapshot;

/** Drafts may not point at anything yet: the ids present, once each. */
const presentIds = (ids: readonly (string | undefined)[]): string[] => [
  ...new Set(ids.filter((id) => id !== undefined)),
];

function nameInLocale(
  translations: { locale: string; name: string }[],
  locale: string,
): string {
  return (
    (translations.find((entry) => entry.locale === locale) ?? translations[0])
      ?.name ?? ""
  );
}

interface PublicAddress {
  origin: string | null;
  timeZone: string;
  locale: string;
  now: Date;
}

/** The public URL of a post only while readers can open it: published, not scheduled, with a slug. */
function publicUrlOf(
  live: RevisionRow | null,
  firstLiveAt: Date | null,
  { origin, timeZone, locale, now }: PublicAddress,
): string | null {
  if (!(live && origin && firstLiveAt) || live.state !== "PUBLISHED")
    return null;
  const snapshot = snapshotOf(live);
  const slug = snapshot.translations[locale]?.slug;
  if (!(slug && isVisible(snapshot, now))) return null;
  return postPublicUrl({ origin, firstLiveAt, timeZone, slug });
}

/**
 * Every post the user may see, with its live and working revision, its category and author names and its views,
 * in a fixed number of queries whatever the count.
 */
export async function listPosts(
  { organizationId, access, user }: AuthenticatedContext,
  now: Date = new Date(),
): Promise<PostListDto> {
  const seesAll = await seesEveryPost(db, organizationId, access, user.id);
  const config = await findOrganizationBlogConfig(db, organizationId);
  const defaultLocale = config?.defaultLocale ?? "";
  const [posts, revisions, origin] = await Promise.all([
    listPostRows(organizationId),
    listCurrentRevisionRows(organizationId, "BLOG_POST"),
    findPublicSiteUrl(db, organizationId),
  ]);
  const address: PublicAddress = {
    origin,
    timeZone: config?.timezone ?? "UTC",
    locale: defaultLocale,
    now,
  };
  const snapshots = revisions.map(snapshotOf);
  const [categories, authors, views] = await Promise.all([
    findCategoryNames(
      organizationId,
      presentIds(snapshots.map((s) => s.categoryId)),
    ),
    findAuthorNames(
      organizationId,
      presentIds(snapshots.map((s) => s.authorProfileId)),
    ),
    sumPostViews(
      organizationId,
      viewsWindowStart(now, config?.timezone ?? "UTC"),
    ),
  ]);
  const categoryNames = new Map(
    categories.map(({ id, translations }) => [
      id,
      nameInLocale(translations, defaultLocale),
    ]),
  );
  const authorNames = new Map(authors.map(({ id, name }) => [id, name]));

  const byEntity = new Map<string, RevisionRow[]>();
  for (const revision of revisions) {
    byEntity.set(revision.entityId, [
      ...(byEntity.get(revision.entityId) ?? []),
      revision,
    ]);
  }
  return {
    items: posts
      .filter((post) => seesAll || post.createdById === user.id)
      .map(({ id, firstLiveAt }) => {
        const own = byEntity.get(id) ?? [];
        const live = own.find((row) => LIVE_STATES.includes(row.state)) ?? null;
        return toPostListItemDto({
          id,
          defaultLocale,
          live,
          working: own.find((row) => !LIVE_STATES.includes(row.state)) ?? null,
          publicUrl: publicUrlOf(live, firstLiveAt, address),
          categoryNames,
          authorNames,
          views: views.get(id),
        });
      }),
  };
}

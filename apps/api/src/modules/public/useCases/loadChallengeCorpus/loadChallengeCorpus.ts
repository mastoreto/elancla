import type { PublicBlogImageDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import { getStorageEnv } from "../../../../core/storage";
import { figureMediaIds } from "../../../blog";
import {
  type EditionRow,
  findShownEditionRow,
  listDevotionalRows,
} from "../../../challenges";
import { listLiveSnapshots } from "../../../editorial";
import {
  findBlogMedia,
  findDevotionalAuthors,
  findOrganizationLocales,
  type PublicDevotionalAuthorRow,
} from "../../data";
import {
  buildDevotionalEntries,
  type DevotionalEntry,
  resolvePublicLocale,
  type ServedLocales,
} from "../../domain";
import { webpVariantsOf } from "../../mappers";

export interface ChallengeCorpus {
  served: ServedLocales;
  timezone: string;
  /** The active edition or, between editions, the last one that ran; `null` when none ever ran. */
  edition: EditionRow | null;
  /** The edition already ended (shown read-only between editions). */
  archived: boolean;
  /** The edition's published devotionals (scheduled ones included), by day. */
  entries: DevotionalEntry[];
  authors: ReadonlyMap<string, PublicDevotionalAuthorRow>;
  /** Webp variants of the covers and figures the response may show, by media id. */
  images: ReadonlyMap<string, PublicBlogImageDto[]>;
  publicBaseUrl: string;
}

const EMPTY_MAP = new Map();

/**
 * Everything the challenge site reads, loaded once per request and calculated in memory: the
 * active edition, the published revisions of its devotionals, their authors and images.
 * ponytail: in-memory scan; an edition has a few dozen devotionals.
 */
export async function loadChallengeCorpus(input: {
  organizationId: string;
  requestedLocale: string | undefined;
  now: Date;
}): Promise<ChallengeCorpus> {
  const { organizationId, requestedLocale, now } = input;
  const organization = await findOrganizationLocales(organizationId);
  if (!organization) throw new NotFoundError("The church was not found");
  const { defaultLocale, locales, timezone } = organization;
  const served = {
    locale: resolvePublicLocale(requestedLocale, locales, defaultLocale),
    defaultLocale,
  };
  const publicBaseUrl = getStorageEnv().MEDIA_PUBLIC_BASE_URL;
  const shown = await findShownEditionRow(db, organizationId);
  if (!shown) {
    return {
      served,
      timezone,
      edition: null,
      archived: false,
      entries: [],
      authors: EMPTY_MAP,
      images: EMPTY_MAP,
      publicBaseUrl,
    };
  }

  const { edition, archived } = shown;
  const [rows, live] = await Promise.all([
    listDevotionalRows(organizationId, edition.id),
    listLiveSnapshots(organizationId, "CHALLENGE_DEVOTIONAL"),
  ]);
  const entries = buildDevotionalEntries(
    live,
    new Set(rows.map((row) => row.id)),
    served,
    now,
    { edition, timezone },
  );
  const authorIds = [
    ...new Set(entries.map((e) => e.snapshot.authorProfileId)),
  ];
  const mediaIds = [
    ...(edition.coverMediaId ? [edition.coverMediaId] : []),
    ...(edition.badgeMediaId ? [edition.badgeMediaId] : []),
    ...entries.flatMap((entry) => [
      ...(entry.snapshot.cover ? [entry.snapshot.cover.mediaId] : []),
      ...figureMediaIds(entry.translation.body ?? {}),
    ]),
  ];
  const [authors, media] = await Promise.all([
    findDevotionalAuthors(organizationId, authorIds, [
      served.locale,
      defaultLocale,
    ]),
    mediaIds.length === 0
      ? []
      : findBlogMedia(organizationId, [...new Set(mediaIds)]),
  ]);
  return {
    served,
    timezone,
    edition,
    archived,
    entries,
    authors: new Map(authors.map((author) => [author.id, author])),
    images: new Map(
      media.map((row) => [row.id, webpVariantsOf(row, publicBaseUrl)]),
    ),
    publicBaseUrl,
  };
}

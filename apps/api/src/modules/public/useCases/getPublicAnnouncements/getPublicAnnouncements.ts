import {
  type AnnouncementSnapshot,
  PUBLIC_ANNOUNCEMENTS_MAX_COUNT,
  type PublicAnnouncementsDto,
} from "@ancla/contracts";
import { NotFoundError } from "../../../../core/errors";
import { getStorageEnv } from "../../../../core/storage";
import { isAnnouncementActive } from "../../../announcements";
import { listLiveSnapshots } from "../../../editorial";
import { findBlogMedia, findOrganizationLocales } from "../../data";
import { pickAnnouncementTranslation, resolvePublicLocale } from "../../domain";
import { toPublicAnnouncementDto, webpVariantsOf } from "../../mappers";

/** Most important first; at the same priority the one that started first. */
const byPriorityThenStart = (
  a: AnnouncementSnapshot,
  b: AnnouncementSnapshot,
): number =>
  b.priority - a.priority || Date.parse(a.startsAt) - Date.parse(b.startsAt);

/**
 * The announcements that are published (a draft, in review or paused one is hidden) and whose
 * period covers `now`, by priority, at most five, in the requested language or the default one.
 * One with no servable translation is omitted. Nothing expires by a job: the period is checked on
 * every read.
 */
export async function getPublicAnnouncements(input: {
  organizationId: string;
  requestedLocale: string | undefined;
  now?: Date;
}): Promise<PublicAnnouncementsDto> {
  const { organizationId, requestedLocale, now = new Date() } = input;
  const organization = await findOrganizationLocales(organizationId);
  if (!organization) throw new NotFoundError("The church was not found");
  const { defaultLocale, locales } = organization;
  const locale = resolvePublicLocale(requestedLocale, locales, defaultLocale);

  const live = await listLiveSnapshots(organizationId, "ANNOUNCEMENT");
  const served = live
    .map(({ entityId, snapshot }) => ({
      id: entityId,
      snapshot: snapshot as unknown as AnnouncementSnapshot,
    }))
    .filter(({ snapshot }) => isAnnouncementActive(snapshot, now))
    .flatMap((entry) => {
      const picked = pickAnnouncementTranslation(entry.snapshot, {
        locale,
        defaultLocale,
      });
      return picked ? [{ ...entry, picked }] : [];
    })
    .sort((a, b) => byPriorityThenStart(a.snapshot, b.snapshot))
    .slice(0, PUBLIC_ANNOUNCEMENTS_MAX_COUNT);

  const mediaIds = served.flatMap(({ snapshot }) =>
    snapshot.imageMediaId ? [snapshot.imageMediaId] : [],
  );
  const media =
    mediaIds.length === 0 ? [] : await findBlogMedia(organizationId, mediaIds);
  const mediaById = new Map(media.map((row) => [row.id, row]));
  const publicBaseUrl = getStorageEnv().MEDIA_PUBLIC_BASE_URL;

  return {
    announcements: served.map((entry) =>
      toPublicAnnouncementDto({
        ...entry,
        image: webpVariantsOf(
          entry.snapshot.imageMediaId
            ? mediaById.get(entry.snapshot.imageMediaId)
            : undefined,
          publicBaseUrl,
        ),
      }),
    ),
  };
}

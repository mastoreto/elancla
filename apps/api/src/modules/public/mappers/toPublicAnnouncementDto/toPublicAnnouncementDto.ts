import type {
  AnnouncementSnapshot,
  PublicAnnouncementDto,
  PublicBlogImageDto,
} from "@ancla/contracts";
import type { PickedAnnouncementTranslation } from "../../domain";

interface ServedAnnouncement {
  id: string;
  snapshot: AnnouncementSnapshot;
  picked: PickedAnnouncementTranslation;
  /** Webp variants of the image; empty when it has none or it is not ready. */
  image: readonly PublicBlogImageDto[];
}

/** Explicit field list: only the id of the announcement (the web remembers it once closed) leaves. */
export function toPublicAnnouncementDto({
  id,
  snapshot,
  picked,
  image,
}: ServedAnnouncement): PublicAnnouncementDto {
  const { title, body, buttonLabel } = picked.translation;
  return {
    id,
    title,
    body,
    ...(snapshot.linkUrl && buttonLabel
      ? { button: { label: buttonLabel, href: snapshot.linkUrl } }
      : {}),
    ...(image.length > 0 ? { image: [...image] } : {}),
    ...(snapshot.theme ? { theme: snapshot.theme } : {}),
    endsAt: snapshot.endsAt,
  };
}

import type {
  ChallengeReading,
  PublicBlogImageDto,
  PublicChallengeEditionDto,
} from "@ancla/contracts";
import { type EditionRow, toCalendarDate } from "../../../challenges";
import { pickLocalizedValue, type ServedLocales } from "../../domain";

type EditionText =
  | "title"
  | "subtitle"
  | "description"
  | "seoDescription"
  | "badgeName";

/** The active edition in the served language (texts missing in it come in the default one). */
export function toPublicChallengeEditionDto(
  edition: EditionRow,
  served: ServedLocales,
  images: ReadonlyMap<string, PublicBlogImageDto[]>,
  archived = false,
): PublicChallengeEditionDto {
  const text = (key: EditionText): string | null =>
    pickLocalizedValue(edition.translations, served, (row) => row[key]);
  const cover = edition.coverMediaId
    ? (images.get(edition.coverMediaId) ?? [])
    : [];
  const badge = edition.badgeMediaId
    ? (images.get(edition.badgeMediaId) ?? [])
    : [];
  const title = text("title") ?? String(edition.year);
  return {
    year: edition.year,
    title,
    subtitle: text("subtitle"),
    description: text("description"),
    seoDescription: text("seoDescription"),
    startsOn: toCalendarDate(edition.startsOn),
    endsOn: toCalendarDate(edition.endsOn),
    readings: edition.readings as unknown as ChallengeReading[],
    cover:
      cover.length > 0 ? { alt: edition.coverAlt ?? "", image: cover } : null,
    badge:
      badge.length > 0
        ? { name: text("badgeName") ?? title, image: badge }
        : null,
    reminderDefaultHour: edition.reminderDefaultHour,
    archived,
  };
}

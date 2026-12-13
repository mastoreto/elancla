import { db } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import {
  findActiveEditionRow,
  findShownEditionRow,
  listDevotionalRows,
} from "../../../challenges";
import { listLiveSnapshots } from "../../../editorial";
import {
  buildDevotionalEntries,
  findOrganizationLocales,
} from "../../../public";
import type { ScoredContent } from "../../domain";

export interface EditionDay {
  devotionalId: string;
  day: number;
  /** When the edition releases the day. */
  releaseAt: Date;
  /** Released already (a day still to come cannot be marked read yet). */
  visible: boolean;
  quizLength: number;
  /** What scoring needs: kind, day and the quiz in every language. */
  scored: ScoredContent;
}

export interface EditionDays {
  edition: {
    id: string;
    year: number;
    title: string;
    badgeName: string | null;
    /** Ended: shown read-only between editions (only with `includeArchived`). */
    archived: boolean;
  } | null;
  days: EditionDay[];
  timezone: string;
  defaultLocale: string;
}

/**
 * The days of the active edition, in the church's default language: what progress, stats and
 * reminders are measured against. ponytail: loaded per request; an edition has a few dozen days.
 */
export async function loadEditionDays(
  organizationId: string,
  now: Date,
  /** Reads (progress, ranking) also see the last edition between editions; writes never do. */
  options: { includeArchived?: boolean } = {},
): Promise<EditionDays> {
  const organization = await findOrganizationLocales(organizationId);
  if (!organization) throw new NotFoundError("The church was not found");
  const { defaultLocale, timezone } = organization;
  const shown = options.includeArchived
    ? await findShownEditionRow(db, organizationId)
    : await findActiveEditionRow(db, organizationId).then((row) =>
        row ? { edition: row, archived: false } : null,
      );
  if (!shown) return { edition: null, days: [], timezone, defaultLocale };
  const { edition, archived } = shown;
  const [rows, live] = await Promise.all([
    listDevotionalRows(organizationId, edition.id),
    listLiveSnapshots(organizationId, "CHALLENGE_DEVOTIONAL"),
  ]);
  const entries = buildDevotionalEntries(
    live,
    new Set(rows.map((row) => row.id)),
    { locale: defaultLocale, defaultLocale },
    now,
    { edition, timezone },
  );
  const text = edition.translations.find((row) => row.locale === defaultLocale);
  return {
    edition: {
      id: edition.id,
      year: edition.year,
      title: text?.title ?? String(edition.year),
      badgeName: text?.badgeName ?? null,
      archived,
    },
    days: entries.map((entry) => ({
      devotionalId: entry.entityId,
      day: entry.snapshot.day,
      releaseAt: entry.releaseAt,
      visible: entry.visible,
      quizLength: entry.translation.quiz?.length ?? 0,
      scored: {
        devotionalId: entry.entityId,
        day: entry.snapshot.day,
        kind: entry.snapshot.kind ?? "article",
        translations: entry.snapshot.translations,
      },
    })),
    timezone,
    defaultLocale,
  };
}

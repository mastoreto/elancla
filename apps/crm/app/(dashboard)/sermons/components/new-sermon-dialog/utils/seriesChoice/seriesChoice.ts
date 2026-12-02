import { type CreateSermonBody, SERMON_SERIES_TITLE_MAX_LENGTH } from "@ancla/contracts";

/** Where a new sermon goes: no series, one that exists, or a new one made on the spot by name. */
export type SeriesChoice =
  | { kind: "none" }
  | { kind: "existing"; seriesId: string }
  | { kind: "new"; title: string };

export const NO_SERIES_CHOICE: SeriesChoice = { kind: "none" };

/** A select holds one string: these two stand for the kinds that are not a series id. */
export const NO_SERIES_VALUE = "none";
export const NEW_SERIES_VALUE = "new";

export function seriesChoiceToSelectValue(choice: SeriesChoice): string {
  if (choice.kind === "existing") return choice.seriesId;
  return choice.kind === "new" ? NEW_SERIES_VALUE : NO_SERIES_VALUE;
}

/** Picking "new" again keeps the name that was typed. */
export function seriesChoiceFromSelectValue(value: string, current: SeriesChoice): SeriesChoice {
  if (value === NO_SERIES_VALUE) return NO_SERIES_CHOICE;
  if (value === NEW_SERIES_VALUE) {
    return current.kind === "new" ? current : { kind: "new", title: "" };
  }
  return { kind: "existing", seriesId: value };
}

export function isSeriesChoiceValid(choice: SeriesChoice): boolean {
  if (choice.kind !== "new") return true;
  const title = choice.title.trim();
  return title !== "" && title.length <= SERMON_SERIES_TITLE_MAX_LENGTH;
}

/** The body of `POST /content/sermons`: the series fields are `seriesId` or `newSeriesTitle`, never both. */
export function toCreateSermonBody(video: string, choice: SeriesChoice): CreateSermonBody {
  const body = { video: video.trim() };
  if (choice.kind === "existing") return { ...body, seriesId: choice.seriesId };
  if (choice.kind === "new") return { ...body, newSeriesTitle: choice.title.trim() };
  return body;
}

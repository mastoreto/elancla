import { describe, expect, test } from "bun:test";
import { sermonSnapshot } from "@ancla/contracts";
import { emptyPassage } from "@/components/content/passage-row";
import { parseTags, toSermonFormValues, toSermonSnapshot } from "./sermonFormValues";

const LOCALES = ["es", "en"] as const;
const PREACHER_ID = "0190a0b2-4c1d-7000-8000-000000000001";
const SERIES_ID = "0190a0b2-4c1d-7000-8000-000000000002";
const COVER_ID = "0190a0b2-4c1d-7000-8000-000000000003";
const PDF_ID = "0190a0b2-4c1d-7000-8000-000000000004";
const NOTES = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "Una nota." }] }],
} as const;

function filledForm() {
  const values = toSermonFormValues(null, LOCALES);
  const es = values.translations.es;
  if (!es) throw new Error("expected the es translation");
  es.title = "La gracia que sorprende";
  es.slug = "la-gracia-que-sorprende";
  es.summary = "Un resumen.";
  es.tagsText = "gracia, fe,, gracia";
  values.preachedOn = "2030-01-05";
  return values;
}

describe("parseTags", () => {
  test("trims, drops blanks and repeats", () => {
    expect(parseTags("fe, esperanza,, fe ")).toEqual(["fe", "esperanza"]);
    expect(parseTags("")).toEqual([]);
  });
});

describe("toSermonFormValues", () => {
  test("a blank form has every language and nothing chosen", () => {
    const values = toSermonFormValues(null, LOCALES);
    expect(Object.keys(values.translations)).toEqual(["es", "en"]);
    expect(values.seriesId).toBe("");
    expect(values.passages).toEqual([]);
    expect(values.featured).toBe(false);
  });

  test("a snapshot the schema rejects gives a blank form instead of breaking the page", () => {
    const values = toSermonFormValues({ translations: {} }, LOCALES);
    expect(values.translations.es?.title).toBe("");
  });

  test("a stored snapshot goes back to the form and out again unchanged", () => {
    const values = filledForm();
    values.preacherProfileId = PREACHER_ID;
    values.seriesId = SERIES_ID;
    values.seriesOrder = "2";
    values.featured = true;
    values.coverMediaId = COVER_ID;
    values.attachments = [{ mediaId: PDF_ID, name: "esquema.pdf" }];
    values.passages = [
      { ...emptyPassage(), book: "John", chapter: "3", verseFrom: "16", verseTo: "18" },
      { ...emptyPassage(), book: "Ps", chapter: "23" },
    ];
    const es = values.translations.es;
    if (es) es.preacherNotes = NOTES;
    const snapshot = toSermonSnapshot(values, "es");
    expect(sermonSnapshot.safeParse(snapshot).success).toBe(true);

    const reopened = toSermonFormValues(snapshot, LOCALES);
    // The slug still matches the title, so it keeps following it (e.g. prefilled from the video).
    expect(reopened.translations.es?.slugEdited).toBe(false);
    expect(reopened.seriesOrder).toBe("2");
    expect(reopened.passages.map((passage) => passage.book)).toEqual(["John", "Ps"]);
    expect(reopened.attachments.map((attachment) => attachment.mediaId)).toEqual([PDF_ID]);
    expect(toSermonSnapshot(reopened, "es")).toEqual(snapshot);
  });

  test("treats a slug that differs from its title's as edited by hand", () => {
    const values = filledForm();
    const es = values.translations.es;
    if (!es) throw new Error("expected the es translation");
    es.slug = "gracia";
    const reopened = toSermonFormValues(toSermonSnapshot(values, "es"), LOCALES);
    expect(reopened.translations.es?.slugEdited).toBe(true);
  });
});

describe("toSermonSnapshot", () => {
  test("the result is exactly what the strict snapshot schema accepts", () => {
    expect(sermonSnapshot.safeParse(toSermonSnapshot(filledForm(), "es")).success).toBe(true);
  });

  test("tags are cleaned and empty optional text is left out", () => {
    const snapshot = toSermonSnapshot(filledForm(), "es") as {
      translations: Record<string, Record<string, unknown>>;
    };
    expect(snapshot.translations.es?.tags).toEqual(["gracia", "fe"]);
    expect(snapshot.translations.es).not.toHaveProperty("seoTitle");
    expect(snapshot.translations.es).not.toHaveProperty("preacherNotes");
  });

  test("a blank language other than the default is left out; the default always goes", () => {
    const snapshot = toSermonSnapshot(filledForm(), "es") as {
      translations: Record<string, unknown>;
    };
    expect(Object.keys(snapshot.translations)).toEqual(["es"]);
    const empty = toSermonSnapshot(toSermonFormValues(null, LOCALES), "en") as {
      translations: Record<string, unknown>;
    };
    expect(Object.keys(empty.translations)).toEqual(["en"]);
  });

  test("the series fields go together, and only when a series is chosen", () => {
    const without = toSermonSnapshot(filledForm(), "es");
    expect(without).not.toHaveProperty("seriesId");
    expect(without).not.toHaveProperty("seriesOrder");
    const values = filledForm();
    values.seriesId = SERIES_ID;
    values.seriesOrder = "1";
    expect(toSermonSnapshot(values, "es")).toMatchObject({ seriesId: SERIES_ID, seriesOrder: 1 });
  });

  test("rows of passages nobody typed in are dropped", () => {
    const values = filledForm();
    values.passages = [emptyPassage(), { ...emptyPassage(), book: "Rom", chapter: "8" }];
    const snapshot = toSermonSnapshot(values, "es") as { passages: unknown[] };
    expect(snapshot.passages).toEqual([{ book: "Rom", chapter: 8 }]);
  });
});

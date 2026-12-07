import { describe, expect, test } from "bun:test";
import { emptyPassage } from "@/components/content/passage-row";
import { toSermonFormValues } from "../sermonFormValues";
import { hasSermonFormErrors, validateSermonForm } from "./validateSermonForm";

const LOCALES = ["es", "en"] as const;

function validForm() {
  const values = toSermonFormValues(null, LOCALES);
  const es = values.translations.es;
  if (!es) throw new Error("expected the es translation");
  es.title = "La gracia que sorprende";
  es.slug = "la-gracia-que-sorprende";
  values.preachedOn = "2030-01-05";
  return values;
}

describe("validateSermonForm", () => {
  test("a complete form has no errors", () => {
    expect(hasSermonFormErrors(validateSermonForm(validForm(), "es"))).toBe(false);
  });

  test("the default language needs title and slug", () => {
    const errors = validateSermonForm(toSermonFormValues(null, LOCALES), "es");
    expect(errors.translations.es?.title).toBeDefined();
    expect(errors.translations.es?.slug).toBeDefined();
    expect(errors.translations.en).toBeUndefined();
  });

  test("a slug with capitals or spaces is reported on the slug", () => {
    const values = validForm();
    const es = values.translations.es;
    if (es) es.slug = "La Gracia";
    expect(validateSermonForm(values, "es").translations.es?.slug).toContain("minúsculas");
  });

  test("the date is required", () => {
    const values = validForm();
    values.preachedOn = "";
    expect(validateSermonForm(values, "es").general.preachedOn).toBeDefined();
  });

  test("a series without a position is reported on the position", () => {
    const values = validForm();
    values.seriesId = "0190a0b2-4c1d-7000-8000-000000000002";
    expect(validateSermonForm(values, "es").general.seriesOrder).toBeDefined();
    values.seriesOrder = "3";
    expect(validateSermonForm(values, "es").general.seriesOrder).toBeUndefined();
  });

  test("passage errors are reported by row, and blank rows are ignored", () => {
    const values = validForm();
    const bad = { ...emptyPassage(), book: "Jude" as const, chapter: "2" };
    values.passages = [emptyPassage(), bad];
    const errors = validateSermonForm(values, "es");
    expect(Object.keys(errors.passages)).toEqual([bad.key]);
    expect(errors.passages[bad.key]?.chapter).toBeDefined();
  });

  test("more than six passages is a general error", () => {
    const values = validForm();
    values.passages = Array.from({ length: 7 }, () => ({
      ...emptyPassage(),
      book: "Gen" as const,
      chapter: "1",
    }));
    expect(validateSermonForm(values, "es").general.passages).toContain("6");
  });

  test("a summary that is too long is reported on the summary", () => {
    const values = validForm();
    const es = values.translations.es;
    if (es) es.summary = "x".repeat(501);
    expect(validateSermonForm(values, "es").translations.es?.summary).toBeDefined();
  });
});

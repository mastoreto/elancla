import { describe, expect, test } from "bun:test";
import { toEpisodeFormValues } from "../episodeFormValues";
import { hasEpisodeFormErrors, validateEpisodeForm } from "./validateEpisodeForm";

const LOCALES = ["es", "en"] as const;

function validValues() {
  const values = toEpisodeFormValues(null, LOCALES);
  values.translations.es = { title: "Gracia y verdad", description: "" };
  values.publishedOn = "2026-11-16";
  return values;
}

describe("validateEpisodeForm", () => {
  test("a title in the default language and a date are enough", () => {
    expect(hasEpisodeFormErrors(validateEpisodeForm(validValues(), "es"))).toBe(false);
  });

  test("the default language needs a title", () => {
    const values = validValues();
    values.translations.es = { title: "  ", description: "" };
    expect(validateEpisodeForm(values, "es").translations.es?.title).toBeDefined();
  });

  test("a language that was started needs its title too", () => {
    const values = validValues();
    values.translations.en = { title: "", description: "Only text" };
    expect(validateEpisodeForm(values, "es").translations.en?.title).toBeDefined();
  });

  test("caps the title at 140 and the description at 2000 characters", () => {
    const values = validValues();
    values.translations.es = { title: "t".repeat(141), description: "d".repeat(2001) };
    const errors = validateEpisodeForm(values, "es").translations.es;
    expect(errors?.title).toBeDefined();
    expect(errors?.description).toBeDefined();
  });

  test("the date is required and must exist", () => {
    const values = validValues();
    for (const invalid of ["", "2026-13-40", "ayer"]) {
      values.publishedOn = invalid;
      expect(validateEpisodeForm(values, "es").general.publishedOn).toBeDefined();
    }
  });

  test("season and number are optional integers within their ranges", () => {
    const values = validValues();
    for (const invalid of ["0", "100", "1.5", "abc"]) {
      values.season = invalid;
      expect(validateEpisodeForm(values, "es").general.season).toBeDefined();
    }
    values.season = "";
    values.number = "10000";
    expect(validateEpisodeForm(values, "es").general.number).toBeDefined();
    values.number = "9999";
    expect(hasEpisodeFormErrors(validateEpisodeForm(values, "es"))).toBe(false);
  });

  test("at most six guests of 80 characters", () => {
    const values = validValues();
    values.guests = Array.from({ length: 7 }, (_, index) => `Invitado ${index}`);
    expect(validateEpisodeForm(values, "es").general.guests).toBeDefined();
    values.guests = ["g".repeat(81)];
    expect(validateEpisodeForm(values, "es").general.guests).toBeDefined();
  });
});

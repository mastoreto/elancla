import { describe, expect, test } from "bun:test";
import { podcastEpisodeSnapshot } from "@ancla/contracts";
import {
  incompleteEpisodeLocales,
  toEpisodeFormValues,
  toEpisodeSnapshot,
} from "./episodeFormValues";

const LOCALES = ["es", "en", "pt"] as const;
const COVER = "11111111-1111-4111-8111-111111111111";

const stored = {
  translations: {
    es: { title: "Gracia y verdad", description: "Una conversación." },
    en: { title: "Grace and truth" },
  },
  season: 2,
  number: 5,
  publishedOn: "2026-11-16",
  guests: ["Ana Pérez", "Luis Gómez"],
  coverMediaId: COVER,
};

describe("toEpisodeFormValues", () => {
  test("a missing snapshot gives a blank form with every language", () => {
    const values = toEpisodeFormValues(null, LOCALES);
    expect(Object.keys(values.translations)).toEqual(["es", "en", "pt"]);
    expect(values).toMatchObject({ season: "", number: "", publishedOn: "", guests: [] });
    expect(values.translations.es).toEqual({ title: "", description: "" });
  });

  test("a snapshot that does not parse is treated as blank", () => {
    expect(toEpisodeFormValues({ nope: true }, LOCALES).publishedOn).toBe("");
  });

  test("fills the fields, blank text for the languages the episode lacks", () => {
    const values = toEpisodeFormValues(stored, LOCALES);
    expect(values.translations.es).toEqual({
      title: "Gracia y verdad",
      description: "Una conversación.",
    });
    expect(values.translations.en).toEqual({ title: "Grace and truth", description: "" });
    expect(values.translations.pt).toEqual({ title: "", description: "" });
    expect(values).toMatchObject({
      season: "2",
      number: "5",
      publishedOn: "2026-11-16",
      guests: ["Ana Pérez", "Luis Gómez"],
      coverMediaId: COVER,
    });
  });
});

describe("toEpisodeSnapshot", () => {
  test("round trips: the unedited form reproduces the snapshot and passes the contract", () => {
    const snapshot = toEpisodeSnapshot(toEpisodeFormValues(stored, LOCALES), "es");
    expect(snapshot).toEqual(stored);
    expect(podcastEpisodeSnapshot.safeParse(snapshot).success).toBe(true);
  });

  test("a blank language other than the default is left out; the default always goes", () => {
    const values = toEpisodeFormValues(null, LOCALES);
    values.publishedOn = "2026-11-16";
    const snapshot = toEpisodeSnapshot(values, "es");
    expect(Object.keys(snapshot.translations as object)).toEqual(["es"]);
  });

  test("an empty season, number and cover are left out", () => {
    const values = toEpisodeFormValues(stored, LOCALES);
    values.season = " ";
    values.number = "";
    values.coverMediaId = "";
    const snapshot = toEpisodeSnapshot(values, "es");
    expect(snapshot).not.toHaveProperty("season");
    expect(snapshot).not.toHaveProperty("number");
    expect(snapshot).not.toHaveProperty("coverMediaId");
  });

  test("trims the text and drops a blank description", () => {
    const values = toEpisodeFormValues(stored, LOCALES);
    values.translations.es = { title: "  Título  ", description: "   " };
    expect(toEpisodeSnapshot(values, "es").translations).toMatchObject({ es: { title: "Título" } });
    expect((toEpisodeSnapshot(values, "es").translations as Record<string, object>).es).toEqual({
      title: "Título",
    });
  });

  test("the guests go as they are", () => {
    const values = toEpisodeFormValues(stored, LOCALES);
    values.guests = ["Marta"];
    expect(toEpisodeSnapshot(values, "es").guests).toEqual(["Marta"]);
  });
});

describe("incompleteEpisodeLocales", () => {
  test("lists the languages with no title yet", () => {
    expect(incompleteEpisodeLocales(toEpisodeFormValues(stored, LOCALES), LOCALES)).toEqual(["pt"]);
  });
});

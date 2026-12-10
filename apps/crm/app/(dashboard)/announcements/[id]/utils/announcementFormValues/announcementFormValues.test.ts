import { describe, expect, test } from "bun:test";
import { announcementSnapshot } from "@ancla/contracts";
import {
  incompleteAnnouncementLocales,
  toAnnouncementFormValues,
  toAnnouncementSnapshot,
} from "./announcementFormValues";

const LOCALES = ["es", "en", "pt"] as const;
const ZONE = "America/Montevideo";
const IMAGE = "11111111-1111-4111-8111-111111111111";

const stored = {
  startsAt: "2026-12-04T12:00:00.000Z",
  endsAt: "2027-01-03T12:00:00.000Z",
  priority: 80,
  imageMediaId: IMAGE,
  linkUrl: "/calendario-anual",
  translations: {
    es: { title: "Culto de Navidad", body: "Te esperamos.", buttonLabel: "Ver horarios" },
    en: { title: "Christmas service", body: "See you there.", buttonLabel: "See times" },
  },
};

describe("toAnnouncementFormValues", () => {
  test("a missing snapshot gives a blank form with every language", () => {
    const values = toAnnouncementFormValues(null, LOCALES, ZONE);
    expect(Object.keys(values.translations)).toEqual(["es", "en", "pt"]);
    expect(values).toMatchObject({ startsAt: "", endsAt: "", priority: "", linkUrl: "" });
    expect(values.translations.es).toEqual({ title: "", body: "", buttonLabel: "" });
  });

  test("a snapshot that does not parse is treated as blank", () => {
    expect(toAnnouncementFormValues({ nope: true }, LOCALES, ZONE).startsAt).toBe("");
  });

  test("shows the dates on the wall clock of the zone and blank text for the missing languages", () => {
    const values = toAnnouncementFormValues(stored, LOCALES, ZONE);
    expect(values.startsAt).toBe("2026-12-04T09:00");
    expect(values.endsAt).toBe("2027-01-03T09:00");
    expect(values).toMatchObject({ priority: "80", linkUrl: "/calendario-anual" });
    expect(values.imageMediaId).toBe(IMAGE);
    expect(values.translations.es?.buttonLabel).toBe("Ver horarios");
    expect(values.translations.pt).toEqual({ title: "", body: "", buttonLabel: "" });
  });
});

describe("toAnnouncementSnapshot", () => {
  test("round-trips a stored snapshot through the form", () => {
    const values = toAnnouncementFormValues(stored, LOCALES, ZONE);
    expect(toAnnouncementSnapshot(values, "es", ZONE)).toEqual(stored);
  });

  test("round-trips an event theme and leaves classic out", () => {
    const christmas = { ...stored, theme: "christmas" };
    const values = toAnnouncementFormValues(christmas, LOCALES, ZONE);
    expect(toAnnouncementSnapshot(values, "es", ZONE)).toEqual(christmas);
    expect(toAnnouncementFormValues(stored, LOCALES, ZONE).theme).toBe("classic");
  });

  test("reads the dates on the zone's wall clock, so another zone gives another instant", () => {
    const values = toAnnouncementFormValues(null, LOCALES, ZONE);
    values.startsAt = "2026-12-04T09:00";
    values.endsAt = "2026-12-05T09:00";
    expect(toAnnouncementSnapshot(values, "es", ZONE)).toMatchObject({
      startsAt: "2026-12-04T12:00:00.000Z",
    });
    expect(toAnnouncementSnapshot(values, "es", "Europe/Madrid")).toMatchObject({
      startsAt: "2026-12-04T08:00:00.000Z",
    });
  });

  test("always sends the default language and leaves out blank ones", () => {
    const values = toAnnouncementFormValues(null, LOCALES, ZONE);
    const snapshot = toAnnouncementSnapshot(values, "es", ZONE);
    expect(Object.keys(snapshot.translations as object)).toEqual(["es"]);
  });

  test("leaves out the blank optional fields instead of sending them empty", () => {
    const values = toAnnouncementFormValues(null, LOCALES, ZONE);
    values.translations.es = { title: " Aviso ", body: "", buttonLabel: "  " };
    const snapshot = toAnnouncementSnapshot(values, "es", ZONE);
    expect(snapshot).toEqual({ translations: { es: { title: "Aviso", body: "" } } });
  });

  test("a snapshot from a complete form passes the contract", () => {
    const values = toAnnouncementFormValues(stored, LOCALES, ZONE);
    expect(announcementSnapshot.safeParse(toAnnouncementSnapshot(values, "es", ZONE)).success).toBe(
      true,
    );
  });

  test("a date that is not a real time is left out", () => {
    const values = toAnnouncementFormValues(null, LOCALES, ZONE);
    values.startsAt = "2026-02-31T10:00";
    expect(toAnnouncementSnapshot(values, "es", ZONE)).not.toHaveProperty("startsAt");
  });
});

describe("incompleteAnnouncementLocales", () => {
  test("lists the languages with no title", () => {
    const values = toAnnouncementFormValues(stored, LOCALES, ZONE);
    expect(incompleteAnnouncementLocales(values, LOCALES)).toEqual(["pt"]);
  });
});

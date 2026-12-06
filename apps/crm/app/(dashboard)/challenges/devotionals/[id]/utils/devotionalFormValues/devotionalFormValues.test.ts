import { describe, expect, test } from "bun:test";
import { challengeDevotionalDraftSnapshot, challengeDevotionalSnapshot } from "@ancla/contracts";
import {
  hasDevotionalFormErrors,
  toDevotionalFormValues,
  toDevotionalSnapshot,
  validateDevotionalForm,
  withTitle,
} from "./devotionalFormValues";

const AUTHOR = "0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b";

describe("devotional form values", () => {
  test("a fresh draft only carries its title and is a valid draft", () => {
    const values = toDevotionalFormValues({ translations: { es: { title: "Volver" } }, day: 2 }, [
      "es",
      "en",
    ]);
    const snapshot = toDevotionalSnapshot(values);
    expect(challengeDevotionalDraftSnapshot.safeParse(snapshot).success).toBe(true);
    expect(Object.keys(snapshot.translations as object)).toEqual(["es"]);
    expect(hasDevotionalFormErrors(validateDevotionalForm(values, "es"))).toBe(true);
  });

  test("a draft without a slug takes it from the title, and keeps following it", () => {
    const values = toDevotionalFormValues({ translations: { es: { title: "Volver al futuro" } } }, [
      "es",
    ]);
    const es = values.translations.es;
    expect(es?.slug).toBe("volver-al-futuro");
    expect(es && withTitle(es, "Otra cosa").slug).toBe("otra-cosa");
  });

  test("a complete form is a snapshot that can be published", () => {
    const values = toDevotionalFormValues(null, ["es"]);
    values.translations.es = withTitle(values.translations.es as never, "Volver al futuro");
    values.day = "1";
    values.passage = { ...values.passage, book: "Eph", chapter: "1" };
    values.authorProfileId = AUTHOR;
    values.publishAt = "2027-01-13T09:00";
    expect(validateDevotionalForm(values, "es")).toEqual({ translations: {}, details: {} });
    const snapshot = toDevotionalSnapshot(values);
    expect(challengeDevotionalSnapshot.safeParse(snapshot).success).toBe(true);
    expect((snapshot.translations as Record<string, { slug: string }>).es?.slug).toBe(
      "volver-al-futuro",
    );
  });
});

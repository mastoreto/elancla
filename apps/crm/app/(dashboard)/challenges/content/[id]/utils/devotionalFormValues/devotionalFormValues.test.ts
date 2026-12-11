import { describe, expect, test } from "bun:test";
import { challengeDevotionalDraftSnapshot, challengeDevotionalSnapshot } from "@ancla/contracts";
import {
  hasDevotionalFormErrors,
  incompleteQuizLocale,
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

  test("a stored quiz survives saving the draft again", () => {
    const quiz = [
      { prompt: "¿Quién escribió Efesios?", options: ["Pablo", "Pedro"], correctIndex: 0 },
      {
        prompt: "¿A quién?",
        options: ["Efeso", "Roma", "Corinto"],
        correctIndex: 0,
        explanation: "Ef 1:1",
      },
    ];
    const values = toDevotionalFormValues({ translations: { es: { title: "Volver", quiz } } }, [
      "es",
    ]);
    expect(validateDevotionalForm(values, "es").translations.es?.quiz).toBeUndefined();
    const snapshot = toDevotionalSnapshot(values);
    expect(challengeDevotionalDraftSnapshot.safeParse(snapshot).success).toBe(true);
    expect((snapshot.translations as Record<string, { quiz: unknown }>).es?.quiz).toEqual(quiz);
  });

  test("an unfinished quiz is an error of its language", () => {
    const values = toDevotionalFormValues({ translations: { es: { title: "Volver" } } }, ["es"]);
    const es = values.translations.es as NonNullable<typeof values.translations.es>;
    es.quiz = [
      { key: "q", prompt: "¿Quién?", options: ["", ""], correctIndex: 0, explanation: "" },
    ];
    expect(validateDevotionalForm(values, "es").translations.es?.quiz).toBeDefined();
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
    expect(validateDevotionalForm(values, "es")).toEqual({ translations: {}, details: {} });
    const snapshot = toDevotionalSnapshot(values);
    expect(challengeDevotionalSnapshot.safeParse(snapshot).success).toBe(true);
    expect((snapshot.translations as Record<string, { slug: string }>).es?.slug).toBe(
      "volver-al-futuro",
    );
  });

  test("an article keeps its kind and never links to another article", () => {
    const values = toDevotionalFormValues({ translations: { es: { title: "Volver" } } }, ["es"]);
    const snapshot = toDevotionalSnapshot(values);
    expect(snapshot.kind).toBe("article");
    expect(snapshot).not.toHaveProperty("linkedDevotionalId");
    expect(snapshot).not.toHaveProperty("publishAt");
  });

  describe("a stand-alone quiz", () => {
    const Questions = [
      { prompt: "¿Quién?", options: ["Pablo", "Pedro"], correctIndex: 0 },
      { prompt: "¿Dónde?", options: ["Efeso", "Roma"], correctIndex: 1 },
    ];

    function quizValues(quiz: unknown[]) {
      const values = toDevotionalFormValues(
        { kind: "quiz", translations: { es: { title: "Preguntas", quiz } } },
        ["es"],
      );
      values.day = "2";
      values.passage = { ...values.passage, book: "Eph", chapter: "1" };
      values.authorProfileId = AUTHOR;
      return values;
    }

    test("is a snapshot that can be published without a body", () => {
      const values = quizValues(Questions);
      expect(validateDevotionalForm(values, "es")).toEqual({ translations: {}, details: {} });
      const snapshot = toDevotionalSnapshot(values);
      expect(snapshot.kind).toBe("quiz");
      expect((snapshot.translations as Record<string, object>).es).not.toHaveProperty("body");
      expect(challengeDevotionalSnapshot.safeParse(snapshot).success).toBe(true);
    });

    test("keeps the article it is linked to", () => {
      const values = quizValues(Questions);
      values.linkedDevotionalId = AUTHOR;
      expect(toDevotionalSnapshot(values).linkedDevotionalId).toBe(AUTHOR);
    });

    test("needs its questions in the main language, but a draft without them saves", () => {
      const values = quizValues([]);
      expect(validateDevotionalForm(values, "es").translations.es?.quiz).toBeDefined();
      expect(incompleteQuizLocale(values)).toBeUndefined();
      expect(challengeDevotionalDraftSnapshot.safeParse(toDevotionalSnapshot(values)).success).toBe(
        true,
      );
    });
  });
});

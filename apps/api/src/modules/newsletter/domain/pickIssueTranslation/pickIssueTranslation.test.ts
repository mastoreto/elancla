import { describe, expect, test } from "bun:test";
import { pickIssueTranslation } from "./pickIssueTranslation";

const translations = [
  { locale: "es", subject: "Hola", body: 1 },
  { locale: "en", subject: "Hello", body: 2 },
];

describe("pickIssueTranslation", () => {
  test("the reader's language wins", () => {
    expect(pickIssueTranslation(translations, "en", "es")?.subject).toBe(
      "Hello",
    );
  });

  test("falls back to the default language", () => {
    expect(pickIssueTranslation(translations, "pt", "es")?.subject).toBe(
      "Hola",
    );
  });

  test("is null when neither exists", () => {
    expect(pickIssueTranslation([translations[1]], "pt", "es")).toBeNull();
  });
});

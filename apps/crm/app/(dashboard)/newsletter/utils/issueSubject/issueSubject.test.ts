import { describe, expect, test } from "bun:test";
import { issueSubject } from "./issueSubject";

const body = { type: "doc", content: [] } as never;

describe("issueSubject", () => {
  test("prefers the default language", () => {
    const translations = { en: { subject: "Hello", body }, es: { subject: "Hola", body } };
    expect(issueSubject({ translations }, "es")).toBe("Hola");
  });

  test("falls back to the first language it has", () => {
    expect(issueSubject({ translations: { en: { subject: "Hello", body } } }, "es")).toBe("Hello");
  });

  test("is null with no translations", () => {
    expect(issueSubject({ translations: {} }, "es")).toBeNull();
  });
});

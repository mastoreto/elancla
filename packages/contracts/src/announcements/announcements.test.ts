import { describe, expect, test } from "bun:test";
import { announcementSnapshot } from "./announcementSnapshot";

const base = (overrides: Record<string, unknown> = {}) => ({
  startsAt: "2026-12-01T03:00:00.000Z",
  endsAt: "2026-12-31T03:00:00.000Z",
  translations: { es: { title: "Culto de Navidad", body: "Te esperamos." } },
  ...overrides,
});

const withButton = (linkUrl: string) =>
  base({
    linkUrl,
    translations: {
      es: { title: "Navidad", body: "Hola", buttonLabel: "Ver horarios" },
    },
  });

describe("announcementSnapshot", () => {
  test("accepts the minimum and fills the default priority", () => {
    expect(announcementSnapshot.parse(base()).priority).toBe(50);
  });

  test("keeps an event theme and rejects an unknown one", () => {
    expect(announcementSnapshot.parse(base({ theme: "christmas" })).theme).toBe(
      "christmas",
    );
    expect(announcementSnapshot.parse(base()).theme).toBeUndefined();
    expect(
      announcementSnapshot.safeParse(base({ theme: "halloween" })).success,
    ).toBe(false);
  });

  test("accepts an offset other than Z", () => {
    expect(
      announcementSnapshot.safeParse(
        base({ startsAt: "2026-12-01T00:00:00-03:00" }),
      ).success,
    ).toBe(true);
  });

  test("rejects a date without offset", () => {
    expect(
      announcementSnapshot.safeParse(base({ startsAt: "2026-12-01T00:00:00" }))
        .success,
    ).toBe(false);
  });

  test.each([
    ["the same instant", "2026-12-01T03:00:00.000Z"],
    ["an earlier instant", "2026-11-30T03:00:00.000Z"],
  ])("rejects an end at %s as the start", (_name, endsAt) => {
    expect(announcementSnapshot.safeParse(base({ endsAt })).success).toBe(
      false,
    );
  });

  test.each([-1, 101, 1.5])("rejects the priority %p", (priority) => {
    expect(announcementSnapshot.safeParse(base({ priority })).success).toBe(
      false,
    );
  });

  test.each([
    "/calendario-anual",
    "/visitanos",
    "/blog/mi-entrada",
    "/",
  ])("accepts the internal link %s", (link) => {
    expect(announcementSnapshot.safeParse(withButton(link)).success).toBe(true);
  });

  test("accepts an https link", () => {
    expect(
      announcementSnapshot.safeParse(withButton("https://example.org/a?b=1"))
        .success,
    ).toBe(true);
  });

  test.each([
    "http://example.org",
    "//example.org",
    "/a//b",
    "javascript:alert(1)",
    "calendario",
    "/with space",
    "/query?x=1",
    "https://",
  ])("rejects the link %s", (link) => {
    expect(announcementSnapshot.safeParse(withButton(link)).success).toBe(
      false,
    );
  });

  test("rejects a link longer than 500 characters", () => {
    expect(
      announcementSnapshot.safeParse(withButton(`/${"a".repeat(500)}`)).success,
    ).toBe(false);
  });

  test("rejects a link whose button label is missing in a language", () => {
    const result = announcementSnapshot.safeParse(
      base({
        linkUrl: "/visitanos",
        translations: {
          es: { title: "Uno", body: "", buttonLabel: "Ver" },
          en: { title: "One", body: "" },
        },
      }),
    );
    expect(result.success).toBe(false);
  });

  test("rejects a button label with no link", () => {
    const result = announcementSnapshot.safeParse(
      base({
        translations: {
          es: { title: "Uno", body: "", buttonLabel: "Ver" },
        },
      }),
    );
    expect(result.success).toBe(false);
  });

  test("rejects a title over 80 and a text over 400", () => {
    expect(
      announcementSnapshot.safeParse(
        base({ translations: { es: { title: "a".repeat(81), body: "" } } }),
      ).success,
    ).toBe(false);
    expect(
      announcementSnapshot.safeParse(
        base({ translations: { es: { title: "a", body: "b".repeat(401) } } }),
      ).success,
    ).toBe(false);
  });

  test("rejects unknown keys and an empty translation map", () => {
    expect(announcementSnapshot.safeParse(base({ extra: 1 })).success).toBe(
      false,
    );
    expect(
      announcementSnapshot.safeParse(base({ translations: {} })).success,
    ).toBe(false);
  });
});

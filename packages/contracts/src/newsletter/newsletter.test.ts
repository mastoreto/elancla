import { describe, expect, test } from "bun:test";
import { upsertNewsletterIssueBody } from "./newsletterCrmDto";
import {
  newsletterTokenBody,
  subscribeNewsletterBody,
} from "./newsletterPublicDto";

const validSubscription = {
  email: "  Ana@Example.test ",
  name: "Ana",
  locale: "es",
  consentVersion: "2026-12",
  source: "/blog",
  ip: "203.0.113.7",
};

const paragraph = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "Hola" }] }],
};

describe("subscribeNewsletterBody", () => {
  test("accepts a complete subscription and trims the email", () => {
    const parsed = subscribeNewsletterBody.parse(validSubscription);
    expect(parsed.email).toBe("Ana@Example.test");
  });

  test("the name and the user agent are optional", () => {
    const { name: _name, ...withoutName } = validSubscription;
    expect(subscribeNewsletterBody.safeParse(withoutName).success).toBe(true);
  });

  test("rejects an invalid email, a long name and unknown fields", () => {
    for (const bad of [
      { ...validSubscription, email: "not-an-email" },
      { ...validSubscription, name: "x".repeat(81) },
      { ...validSubscription, locale: "spanish" },
      { ...validSubscription, extra: true },
    ]) {
      expect(subscribeNewsletterBody.safeParse(bad).success).toBe(false);
    }
  });
});

describe("newsletterTokenBody", () => {
  test("needs a token and nothing else", () => {
    expect(newsletterTokenBody.safeParse({ token: "abc" }).success).toBe(true);
    expect(newsletterTokenBody.safeParse({ token: "" }).success).toBe(false);
    expect(newsletterTokenBody.safeParse({}).success).toBe(false);
  });
});

describe("upsertNewsletterIssueBody", () => {
  const translations = { es: { subject: "Hola", body: paragraph } };

  test("posts default to none and at least one language is required", () => {
    expect(upsertNewsletterIssueBody.parse({ translations }).postIds).toEqual(
      [],
    );
    expect(
      upsertNewsletterIssueBody.safeParse({ translations: {} }).success,
    ).toBe(false);
  });

  test("accepts up to six different posts", () => {
    const ids = Array.from(
      { length: 6 },
      (_, index) => `01900000-0000-7000-8000-00000000000${index}`,
    );
    expect(
      upsertNewsletterIssueBody.safeParse({ postIds: ids, translations })
        .success,
    ).toBe(true);
    const seven = [...ids, "01900000-0000-7000-8000-000000000009"];
    expect(
      upsertNewsletterIssueBody.safeParse({ postIds: seven, translations })
        .success,
    ).toBe(false);
    expect(
      upsertNewsletterIssueBody.safeParse({
        postIds: [ids[0], ids[0]],
        translations,
      }).success,
    ).toBe(false);
  });

  test("rejects a subject over 140 characters", () => {
    const long = { es: { subject: "x".repeat(141), body: paragraph } };
    expect(
      upsertNewsletterIssueBody.safeParse({ translations: long }).success,
    ).toBe(false);
  });
});

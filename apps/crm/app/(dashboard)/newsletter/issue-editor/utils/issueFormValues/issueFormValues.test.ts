import { describe, expect, test } from "bun:test";
import {
  type NewsletterIssueDto,
  type RichTextDoc,
  updateNewsletterIssueBody,
  upsertNewsletterIssueBody,
} from "@ancla/contracts";
import {
  EMPTY_ISSUE_BODY,
  hasIssueErrors,
  hasUnsavedIssueChanges,
  incompleteIssueLocales,
  isIssueBodyEmpty,
  toIssueFormValues,
  toUpdateIssueBody,
  toUpsertIssueBody,
  validateIssueForm,
} from "./issueFormValues";

const LOCALES = ["es", "en", "pt"] as const;
const POST = "22222222-2222-4222-8222-222222222222";
const TEXT: RichTextDoc = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "Hola" }] }],
};

const issue: NewsletterIssueDto = {
  id: "11111111-1111-4111-8111-111111111111",
  version: 3,
  status: "DRAFT",
  postIds: [POST],
  translations: { es: { subject: "Novedades", body: TEXT } },
  recipients: { delivered: 0, pending: 5 },
  createdAt: "2026-12-01T10:00:00.000Z",
  sentAt: null,
};

function values(
  es: { subject: string; body: RichTextDoc },
  en = { subject: "", body: EMPTY_ISSUE_BODY },
) {
  const base = toIssueFormValues(null, LOCALES);
  return { ...base, translations: { ...base.translations, es, en } };
}

describe("toIssueFormValues", () => {
  test("a blank form has every language empty and no post", () => {
    const form = toIssueFormValues(null, LOCALES);
    expect(form.postIds).toEqual([]);
    expect(form.translations.es).toEqual({ subject: "", body: EMPTY_ISSUE_BODY });
  });

  test("fills what the issue holds, blank for the other languages", () => {
    const form = toIssueFormValues(issue, LOCALES);
    expect(form.postIds).toEqual([POST]);
    expect(form.translations.es?.subject).toBe("Novedades");
    expect(form.translations.en?.subject).toBe("");
  });
});

describe("isIssueBodyEmpty", () => {
  test("only empty paragraphs count as empty", () => {
    expect(isIssueBodyEmpty(EMPTY_ISSUE_BODY)).toBe(true);
    expect(isIssueBodyEmpty(TEXT)).toBe(false);
  });
});

describe("toUpsertIssueBody", () => {
  test("sends the default language and only the complete optional ones", () => {
    const form = values({ subject: " Novedades ", body: TEXT }, { subject: "News", body: TEXT });
    const body = toUpsertIssueBody(form, "es");
    expect(Object.keys(body.translations)).toEqual(["es", "en"]);
    expect(body.translations.es?.subject).toBe("Novedades");
    expect(upsertNewsletterIssueBody.safeParse(body).success).toBe(true);
  });

  test("leaves out an empty optional language", () => {
    const body = toUpsertIssueBody(values({ subject: "Hola", body: TEXT }), "es");
    expect(Object.keys(body.translations)).toEqual(["es"]);
  });

  test("the update body carries the version", () => {
    const body = toUpdateIssueBody(toIssueFormValues(issue, LOCALES), "es", issue.version);
    expect(body.version).toBe(3);
    expect(updateNewsletterIssueBody.safeParse(body).success).toBe(true);
  });
});

describe("validateIssueForm", () => {
  test("the default language needs a subject and a body", () => {
    const errors = validateIssueForm(values({ subject: "", body: EMPTY_ISSUE_BODY }), "es");
    expect(errors.translations.es?.subject).toBeDefined();
    expect(errors.translations.es?.body).toBeDefined();
    expect(hasIssueErrors(errors)).toBe(true);
  });

  test("an optional language with only one field is an error", () => {
    const errors = validateIssueForm(
      values({ subject: "Hola", body: TEXT }, { subject: "News", body: EMPTY_ISSUE_BODY }),
      "es",
    );
    expect(errors.translations.en?.body).toBeDefined();
    expect(errors.translations.es).toBeUndefined();
  });

  test("a complete form has no errors", () => {
    expect(hasIssueErrors(validateIssueForm(values({ subject: "Hola", body: TEXT }), "es"))).toBe(
      false,
    );
  });

  test("a subject over the limit is an error", () => {
    const errors = validateIssueForm(values({ subject: "x".repeat(141), body: TEXT }), "es");
    expect(errors.translations.es?.subject).toBeDefined();
  });
});

describe("incompleteIssueLocales", () => {
  test("flags a default language that lacks a field and half-filled ones", () => {
    const form = values(
      { subject: "Hola", body: EMPTY_ISSUE_BODY },
      { subject: "News", body: EMPTY_ISSUE_BODY },
    );
    expect(incompleteIssueLocales(form, LOCALES, "es")).toEqual(["es", "en"]);
  });

  test("a blank optional language is not flagged", () => {
    expect(incompleteIssueLocales(values({ subject: "Hola", body: TEXT }), LOCALES, "es")).toEqual(
      [],
    );
  });
});

describe("hasUnsavedIssueChanges", () => {
  test("compares against the starting values", () => {
    const initial = toIssueFormValues(issue, LOCALES);
    expect(hasUnsavedIssueChanges(initial, toIssueFormValues(issue, LOCALES))).toBe(false);
    expect(hasUnsavedIssueChanges(initial, { ...initial, postIds: [] })).toBe(true);
  });
});

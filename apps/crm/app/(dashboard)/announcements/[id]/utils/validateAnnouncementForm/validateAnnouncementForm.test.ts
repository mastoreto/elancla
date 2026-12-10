import { describe, expect, test } from "bun:test";
import type { AnnouncementFormValues } from "../../types";
import { hasAnnouncementFormErrors, validateAnnouncementForm } from "./validateAnnouncementForm";

const ZONE = "America/Montevideo";

const valid = (overrides: Partial<AnnouncementFormValues> = {}): AnnouncementFormValues => ({
  translations: { es: { title: "Culto de Navidad", body: "Te esperamos.", buttonLabel: "" } },
  startsAt: "2026-12-04T09:00",
  endsAt: "2027-01-03T09:00",
  priority: "60",
  linkUrl: "",
  imageMediaId: "",
  theme: "classic",
  ...overrides,
});

const validate = (values: AnnouncementFormValues) => validateAnnouncementForm(values, "es", ZONE);

describe("validateAnnouncementForm", () => {
  test("a complete form has no errors", () => {
    expect(hasAnnouncementFormErrors(validate(valid()))).toBe(false);
  });

  test("a blank title marks the title of that language", () => {
    const errors = validate(
      valid({ translations: { es: { title: " ", body: "", buttonLabel: "" } } }),
    );
    expect(errors.translations.es?.title).toBeDefined();
  });

  test("a text over the limit marks the body", () => {
    const errors = validate(
      valid({ translations: { es: { title: "Aviso", body: "a".repeat(401), buttonLabel: "" } } }),
    );
    expect(errors.translations.es?.body).toBeDefined();
  });

  test("blank dates are reported as missing", () => {
    const errors = validate(valid({ startsAt: "", endsAt: "" }));
    expect(errors.general.startsAt).toBeDefined();
    expect(errors.general.endsAt).toBeDefined();
  });

  test("an end that is not after the start marks the end", () => {
    const errors = validate(valid({ endsAt: "2026-12-04T09:00" }));
    expect(errors.general.endsAt).toBeDefined();
    expect(errors.general.startsAt).toBeUndefined();
  });

  test("a priority out of range or not a number marks the priority", () => {
    expect(validate(valid({ priority: "101" })).general.priority).toBeDefined();
    expect(validate(valid({ priority: "-1" })).general.priority).toBeDefined();
    expect(validate(valid({ priority: "alta" })).general.priority).toBeDefined();
    expect(validate(valid({ priority: "" })).general.priority).toBeUndefined();
  });

  test("a link needs the button label of every language", () => {
    const errors = validate(valid({ linkUrl: "/visitanos" }));
    expect(errors.general.linkUrl).toContain("etiqueta");
  });

  test("a button label without a link is reported on the link", () => {
    const errors = validate(
      valid({ translations: { es: { title: "Aviso", body: "", buttonLabel: "Ver" } } }),
    );
    expect(errors.general.linkUrl).toContain("etiqueta");
  });

  test("a link and its labels are valid together", () => {
    const errors = validate(
      valid({
        linkUrl: "https://example.org/a",
        translations: { es: { title: "Aviso", body: "", buttonLabel: "Ver" } },
      }),
    );
    expect(hasAnnouncementFormErrors(errors)).toBe(false);
  });

  test("an external link that is not https says what is accepted", () => {
    const errors = validate(
      valid({
        linkUrl: "http://example.org",
        translations: { es: { title: "Aviso", body: "", buttonLabel: "Ver" } },
      }),
    );
    expect(errors.general.linkUrl).toContain("https://");
  });
});

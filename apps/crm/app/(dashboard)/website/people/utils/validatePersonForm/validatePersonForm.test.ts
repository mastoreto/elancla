import { describe, expect, test } from "bun:test";
import { toPersonFormValues } from "../personFormValues";
import { hasFormErrors, validatePersonForm } from "./validatePersonForm";

const SITE = { locales: ["es", "en"], defaultLocale: "es" };

/** A new person with every role switched on, so the role rules apply. */
function validValues() {
  const values = toPersonFormValues(null, SITE.locales);
  values.name = "Ana";
  for (const role of [values.team, values.blogAuthor, values.preacher, values.podcastHost]) {
    role.enabled = true;
  }
  return values;
}

describe("validatePersonForm", () => {
  test("a name and no team title is valid", () => {
    expect(hasFormErrors(validatePersonForm(validValues(), SITE))).toBe(false);
  });

  test("a role switched on without any title is valid", () => {
    const values = validValues();
    values.blogAuthor.titles = { es: "", en: "" };
    expect(hasFormErrors(validatePersonForm(values, SITE))).toBe(false);
  });

  test("a role switched off is not validated, since it is not sent", () => {
    const values = validValues();
    values.preacher = { ...values.preacher, enabled: false, order: "x", titles: { en: "P" } };
    expect(hasFormErrors(validatePersonForm(values, SITE))).toBe(false);
  });

  test("requires a name and caps its length", () => {
    const values = validValues();
    values.name = "   ";
    expect(validatePersonForm(values, SITE).name).toBeDefined();
    values.name = "a".repeat(121);
    expect(validatePersonForm(values, SITE).name).toBeDefined();
  });

  test("the order is an integer from 0 to 9999", () => {
    const values = validValues();
    for (const invalid of ["", "-1", "1.5", "abc", "10000"]) {
      values.team.order = invalid;
      expect(validatePersonForm(values, SITE).order).toBeDefined();
    }
    values.team.order = "9999";
    expect(validatePersonForm(values, SITE).order).toBeUndefined();
  });

  test("a title in another language needs the default language one", () => {
    const values = validValues();
    values.team.titles = { es: "", en: "Pastor" };
    expect(validatePersonForm(values, SITE).teamTitle).toBeDefined();
    values.team.titles = { es: "Pastor", en: "" };
    expect(validatePersonForm(values, SITE).teamTitle).toBeUndefined();
  });

  test("caps the title at 80 and the bio at 600 characters", () => {
    const values = validValues();
    values.team.titles = { es: "t".repeat(81), en: "" };
    values.bios = { es: "b".repeat(601), en: "" };
    const errors = validatePersonForm(values, SITE);
    expect(errors.teamTitle).toBeDefined();
    expect(errors.bio).toBeDefined();
  });

  test("the preacher role has its own order and title rules", () => {
    const values = validValues();
    values.preacher.order = "x";
    values.preacher.titles = { es: "", en: "Preacher" };
    const errors = validatePersonForm(values, SITE);
    expect(errors.preacherOrder).toBeDefined();
    expect(errors.preacherTitle).toBeDefined();
    expect(errors.order).toBeUndefined();
    values.preacher.order = "2";
    values.preacher.titles = { es: "Predicador", en: "" };
    expect(hasFormErrors(validatePersonForm(values, SITE))).toBe(false);
  });

  test("the podcast host role has its own order and title rules", () => {
    const values = validValues();
    values.podcastHost.order = "x";
    values.podcastHost.titles = { es: "", en: "Host" };
    const errors = validatePersonForm(values, SITE);
    expect(errors.podcastHostOrder).toBeDefined();
    expect(errors.podcastHostTitle).toBeDefined();
    expect(errors.order).toBeUndefined();
    values.podcastHost.order = "2";
    values.podcastHost.titles = { es: "Conductor", en: "" };
    expect(hasFormErrors(validatePersonForm(values, SITE))).toBe(false);
  });

  test("the blog author role has its own order and title rules", () => {
    const values = validValues();
    values.blogAuthor.order = "x";
    values.blogAuthor.titles = { es: "", en: "Author" };
    const errors = validatePersonForm(values, SITE);
    expect(errors.blogAuthorOrder).toBeDefined();
    expect(errors.blogAuthorTitle).toBeDefined();
    expect(errors.order).toBeUndefined();
  });

  test("blog author stats: at most 4 per language, both texts, within limits and with a title", () => {
    const values = validValues();
    values.blogAuthor.titles = { es: "Autor", en: "" };
    const row = { label: "Años", value: "12" };
    values.blogAuthor.stats = { es: [row, row, row, row], en: [] };
    expect(validatePersonForm(values, SITE).blogAuthorStats).toBeUndefined();
    values.blogAuthor.stats = { es: [row, row, row, row, row], en: [] };
    expect(validatePersonForm(values, SITE).blogAuthorStats).toBeDefined();
    values.blogAuthor.stats = { es: [{ label: "Años", value: "" }], en: [] };
    expect(validatePersonForm(values, SITE).blogAuthorStats).toBeDefined();
    values.blogAuthor.stats = { es: [{ label: "l".repeat(31), value: "1" }], en: [] };
    expect(validatePersonForm(values, SITE).blogAuthorStats).toBeDefined();
    values.blogAuthor.stats = { es: [{ label: " ", value: " " }], en: [] };
    expect(validatePersonForm(values, SITE).blogAuthorStats).toBeUndefined();
    values.blogAuthor.stats = { es: [], en: [row] };
    expect(validatePersonForm(values, SITE).blogAuthorStats).toBeDefined();
  });
});

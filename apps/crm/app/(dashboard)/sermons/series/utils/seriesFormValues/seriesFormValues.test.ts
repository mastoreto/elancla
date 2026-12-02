import { describe, expect, test } from "bun:test";
import type { SermonSeriesDto } from "@ancla/contracts";
import {
  hasSeriesErrors,
  incompleteSeriesLocales,
  nextSeriesOrder,
  toSeriesFormValues,
  toUpdateSeriesBody,
  toUpsertSeriesBody,
  validateSeriesForm,
} from "./seriesFormValues";

const LOCALES = ["es", "en", "pt"] as const;
const ID = "11111111-1111-4111-8111-111111111111";
const COVER_ID = "22222222-2222-4222-8222-222222222222";

const series: SermonSeriesDto = {
  id: ID,
  version: 3,
  order: 2,
  plannedCount: 12,
  youtubePlaylistId: null,
  cover: {
    id: COVER_ID,
    purpose: "contentImage",
    status: "ready",
    contentType: "image/webp",
    size: 10,
    originalName: "portada.webp",
    variants: [],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  sermonCount: 4,
  firstPreachedOn: "2026-01-04",
  lastPreachedOn: "2026-02-01",
  translations: {
    es: { title: "Romanos", slug: "romanos", description: "Un estudio.", tags: ["fe", "gracia"] },
    en: { title: "Romans", slug: "romans", description: null, tags: [] },
  },
};

function validValues() {
  const values = toSeriesFormValues(null, LOCALES);
  values.translations.es = {
    title: "Romanos",
    slug: "romanos",
    slugEdited: true,
    description: "",
    tagsText: "",
  };
  return values;
}

describe("toSeriesFormValues", () => {
  test("a blank form starts after the existing series, without a total or cover", () => {
    const values = toSeriesFormValues(null, LOCALES, [0, 4, 2]);
    expect(values).toMatchObject({ order: "5", plannedCount: "", cover: null });
    expect(values.translations.es).toEqual({
      title: "",
      slug: "",
      slugEdited: false,
      description: "",
      tagsText: "",
    });
    expect(nextSeriesOrder([])).toBe(0);
  });

  test("fills every language, blank where the series has none", () => {
    const values = toSeriesFormValues(series, LOCALES);
    expect(values).toMatchObject({ order: "2", plannedCount: "12", cover: series.cover });
    expect(values.translations.es).toMatchObject({
      title: "Romanos",
      slugEdited: true,
      description: "Un estudio.",
      tagsText: "fe, gracia",
    });
    expect(values.translations.pt?.title).toBe("");
  });

  test("a series without a planned total shows it blank", () => {
    expect(toSeriesFormValues({ ...series, plannedCount: null }, LOCALES).plannedCount).toBe("");
  });
});

describe("toUpsertSeriesBody", () => {
  test("round trips: the unedited form reproduces the series", () => {
    const body = toUpsertSeriesBody(toSeriesFormValues(series, LOCALES), "es");
    expect(body).toEqual({
      coverMediaId: COVER_ID,
      plannedCount: 12,
      order: 2,
      translations: series.translations,
    });
  });

  test("trims, nulls the blank description and leaves out blank languages", () => {
    const values = validValues();
    values.translations.es = {
      title: "  Romanos ",
      slug: "romanos",
      slugEdited: true,
      description: "  ",
      tagsText: "",
    };
    values.plannedCount = " 8 ";
    expect(toUpsertSeriesBody(values, "es")).toEqual({
      coverMediaId: null,
      plannedCount: 8,
      order: 0,
      translations: { es: { title: "Romanos", slug: "romanos", description: null, tags: [] } },
    });
  });

  test("the update body carries the version read", () => {
    expect(toUpdateSeriesBody(validValues(), "es", 3).version).toBe(3);
  });
});

describe("validateSeriesForm", () => {
  test("a title and slug in the default language are enough", () => {
    expect(hasSeriesErrors(validateSeriesForm(validValues(), "es"))).toBe(false);
  });

  test("the default language is required even when blank", () => {
    const errors = validateSeriesForm(toSeriesFormValues(null, LOCALES), "es");
    expect(errors.translations.es?.title).toBeDefined();
    expect(errors.translations.es?.slug).toBeDefined();
    expect(errors.translations.en).toBeUndefined();
  });

  test("another language is validated once it has anything typed", () => {
    const values = validValues();
    values.translations.en = {
      title: "",
      slug: "",
      slugEdited: false,
      description: "Only a description",
      tagsText: "",
    };
    const errors = validateSeriesForm(values, "es");
    expect(errors.translations.en?.title).toBeDefined();
    expect(errors.translations.en?.slug).toBeDefined();
  });

  test("caps the title, the slug shape, the description and the tags", () => {
    const values = validValues();
    values.translations.es = {
      title: "t".repeat(81),
      slug: "Slug Malo",
      slugEdited: true,
      description: "d".repeat(601),
      tagsText: "a,b,c,d,e,f,g,h,i",
    };
    expect(Object.keys(validateSeriesForm(values, "es").translations.es ?? {}).sort()).toEqual([
      "description",
      "slug",
      "tags",
      "title",
    ]);
    values.translations.es.tagsText = "x".repeat(41);
    expect(validateSeriesForm(values, "es").translations.es?.tags).toBeDefined();
  });

  test("the order is an integer from 0 to 9999", () => {
    const values = validValues();
    for (const invalid of ["", "-1", "1.5", "abc", "10000"]) {
      values.order = invalid;
      expect(validateSeriesForm(values, "es").order).toBeDefined();
    }
    values.order = "9999";
    expect(validateSeriesForm(values, "es").order).toBeUndefined();
  });

  test("the planned total is blank or an integer from 1 to 999", () => {
    const values = validValues();
    for (const invalid of ["0", "1000", "-2", "2.5", "x"]) {
      values.plannedCount = invalid;
      expect(validateSeriesForm(values, "es").plannedCount).toBeDefined();
    }
    for (const valid of ["", "  ", "1", "999"]) {
      values.plannedCount = valid;
      expect(validateSeriesForm(values, "es").plannedCount).toBeUndefined();
    }
  });
});

describe("incompleteSeriesLocales", () => {
  test("flags the languages without a title", () => {
    expect(incompleteSeriesLocales(toSeriesFormValues(series, LOCALES), LOCALES)).toEqual(["pt"]);
  });
});

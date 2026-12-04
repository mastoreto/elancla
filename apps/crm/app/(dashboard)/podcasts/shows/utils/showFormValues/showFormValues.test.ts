import { describe, expect, test } from "bun:test";
import {
  type PodcastShowDto,
  updatePodcastShowBody,
  upsertPodcastShowBody,
} from "@ancla/contracts";
import {
  hasShowErrors,
  incompleteShowLocales,
  nextShowOrder,
  toShowFormValues,
  toUpdateShowBody,
  toUpsertShowBody,
  validateShowForm,
} from "./showFormValues";

const LOCALES = ["es", "en", "pt"] as const;
const ID = "11111111-1111-4111-8111-111111111111";
const HOST = "22222222-2222-4222-8222-222222222222";

const show: PodcastShowDto = {
  id: ID,
  version: 4,
  order: 2,
  cover: null,
  hosts: [{ id: HOST, name: "Ana Pérez" }],
  episodeCount: 3,
  translations: {
    es: { name: "Café con fe", slug: "cafe-con-fe", description: "Conversaciones." },
    en: { name: "Coffee and faith", slug: "coffee-and-faith", description: null },
  },
};

describe("toShowFormValues", () => {
  test("a blank form puts a new show after the existing ones, with no host", () => {
    const values = toShowFormValues(null, LOCALES, [0, 3]);
    expect(values.order).toBe("4");
    expect(values.hostIds).toEqual([]);
    expect(values.cover).toBeNull();
    expect(values.translations.es).toEqual({
      name: "",
      slug: "",
      slugEdited: false,
      description: "",
    });
  });

  test("fills every language, blank where the show has none", () => {
    const values = toShowFormValues(show, LOCALES);
    expect(values.order).toBe("2");
    expect(values.hostIds).toEqual([HOST]);
    expect(values.translations.es?.description).toBe("Conversaciones.");
    expect(values.translations.en?.description).toBe("");
    expect(values.translations.pt?.name).toBe("");
  });

  test("nextShowOrder starts at zero", () => {
    expect(nextShowOrder([])).toBe(0);
  });
});

describe("toUpsertShowBody", () => {
  test("round trips: the unedited form reproduces the show and passes the contract", () => {
    const body = toUpsertShowBody(toShowFormValues(show, LOCALES), "es");
    expect(body).toEqual({
      coverMediaId: null,
      order: 2,
      hostIds: [HOST],
      translations: {
        es: { name: "Café con fe", slug: "cafe-con-fe", description: "Conversaciones." },
        en: { name: "Coffee and faith", slug: "coffee-and-faith", description: null },
      },
    });
    expect(upsertPodcastShowBody.safeParse(body).success).toBe(true);
  });

  test("a blank language other than the default is not sent; the default always is", () => {
    const values = toShowFormValues(null, LOCALES);
    expect(Object.keys(toUpsertShowBody(values, "es").translations)).toEqual(["es"]);
  });

  test("trims the text and turns a blank description into null", () => {
    const values = toShowFormValues(null, LOCALES);
    values.translations.es = {
      name: " Raíces ",
      slug: " raices ",
      slugEdited: true,
      description: "  ",
    };
    expect(toUpsertShowBody(values, "es").translations.es).toEqual({
      name: "Raíces",
      slug: "raices",
      description: null,
    });
  });

  test("the update body carries the version read and passes the contract", () => {
    const body = toUpdateShowBody(toShowFormValues(show, LOCALES), "es", show.version);
    expect(body.version).toBe(4);
    expect(updatePodcastShowBody.safeParse(body).success).toBe(true);
  });
});

describe("validateShowForm", () => {
  function validValues() {
    const values = toShowFormValues(null, LOCALES);
    values.translations.es = {
      name: "Raíces",
      slug: "raices",
      slugEdited: true,
      description: "",
    };
    return values;
  }

  test("a name and a slug in the default language are enough", () => {
    expect(hasShowErrors(validateShowForm(validValues(), "es"))).toBe(false);
  });

  test("the default language needs a name and a valid slug", () => {
    const values = toShowFormValues(null, LOCALES);
    const errors = validateShowForm(values, "es");
    expect(errors.translations.es?.name).toBeDefined();
    expect(errors.translations.es?.slug).toBeDefined();
    values.translations.es = { name: "x", slug: "Not A Slug", slugEdited: true, description: "" };
    expect(validateShowForm(values, "es").translations.es?.slug).toBeDefined();
  });

  test("a language that was started must be complete", () => {
    const values = validValues();
    values.translations.en = { name: "", slug: "", slugEdited: false, description: "Only text" };
    expect(validateShowForm(values, "es").translations.en?.name).toBeDefined();
  });

  test("caps the name, the slug and the description", () => {
    const values = validValues();
    values.translations.es = {
      name: "n".repeat(81),
      slug: "s".repeat(81),
      slugEdited: true,
      description: "d".repeat(1001),
    };
    const errors = validateShowForm(values, "es").translations.es;
    expect(errors?.name).toBeDefined();
    expect(errors?.slug).toBeDefined();
    expect(errors?.description).toBeDefined();
  });

  test("the order is an integer from 0 to 9999", () => {
    const values = validValues();
    for (const invalid of ["", "-1", "1.5", "abc", "10000"]) {
      values.order = invalid;
      expect(validateShowForm(values, "es").order).toBeDefined();
    }
    values.order = "9999";
    expect(validateShowForm(values, "es").order).toBeUndefined();
  });

  test("at most six hosts", () => {
    const values = validValues();
    values.hostIds = Array.from({ length: 7 }, (_, index) => `host-${index}`);
    expect(validateShowForm(values, "es").hosts).toBeDefined();
  });
});

describe("incompleteShowLocales", () => {
  test("lists the languages with no name yet", () => {
    const values = toShowFormValues(show, LOCALES);
    expect(incompleteShowLocales(values, LOCALES)).toEqual(["pt"]);
  });
});

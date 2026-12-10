import { describe, expect, test } from "bun:test";
import type { PersonProfileDto } from "@ancla/contracts";
import { toPersonFormValues, toUpsertPersonBody } from "./personFormValues";

const LOCALES = ["es", "en", "pt"] as const;
const ID = "11111111-1111-4111-8111-111111111111";

const person: PersonProfileDto = {
  id: ID,
  name: "Ana Pérez",
  photo: null,
  userId: null,
  translations: { es: { bio: "Sirve desde 2010." }, en: { bio: null } },
  roles: [
    {
      context: "team",
      visible: false,
      order: 3,
      translations: { es: { title: "Pastora", stats: [] }, en: { title: "Pastor", stats: [] } },
    },
    {
      context: "preacher",
      visible: true,
      order: 1,
      translations: { es: { title: "Predicadora", stats: [] } },
    },
  ],
};

describe("toPersonFormValues", () => {
  test("a blank profile has no role yet; each starts visible, first and without any title", () => {
    const values = toPersonFormValues(null, LOCALES);
    expect(values).toMatchObject({ name: "", photo: null, userId: null });
    expect(values.team).toEqual({
      enabled: false,
      visible: true,
      order: "0",
      titles: { es: "", en: "", pt: "" },
      stats: { es: [], en: [], pt: [] },
    });
    expect(values.blogAuthor.titles).toEqual({ es: "", en: "", pt: "" });
    expect(values.preacher).toEqual(values.team);
    expect(values.podcastHost).toEqual(values.team);
  });

  test("fills every locale, with empty text where the person has none", () => {
    const values = toPersonFormValues(person, LOCALES);
    expect(values.bios).toEqual({ es: "Sirve desde 2010.", en: "", pt: "" });
    expect(values.team).toEqual({
      enabled: true,
      visible: false,
      order: "3",
      titles: { es: "Pastora", en: "Pastor", pt: "" },
      stats: { es: [], en: [], pt: [] },
    });
  });

  test("the preacher role is edited apart from the team one", () => {
    const values = toPersonFormValues(person, LOCALES);
    expect(values.preacher).toEqual({
      enabled: true,
      visible: true,
      order: "1",
      titles: { es: "Predicadora", en: "", pt: "" },
      stats: { es: [], en: [], pt: [] },
    });
    expect(values.team.titles.es).toBe("Pastora");
  });
});

describe("the podcast host role", () => {
  test("is edited apart and round trips in the body", () => {
    const withHost: PersonProfileDto = {
      ...person,
      roles: [
        ...person.roles,
        {
          context: "podcast-host",
          visible: true,
          order: 2,
          translations: { es: { title: "Conductora", stats: [] } },
        },
      ],
    };
    const values = toPersonFormValues(withHost, LOCALES);
    expect(values.podcastHost.titles).toEqual({ es: "Conductora", en: "", pt: "" });
    expect(values.preacher.titles.es).toBe("Predicadora");
    expect(toUpsertPersonBody(values, LOCALES).roles).toEqual(withHost.roles);
  });

  test("switching it off removes the role; switching it on adds it", () => {
    const blank = toPersonFormValues(null, LOCALES);
    blank.podcastHost = {
      ...blank.podcastHost,
      enabled: true,
      order: "3",
      titles: { es: " Host " },
    };
    expect(toUpsertPersonBody(blank, LOCALES).roles).toEqual([
      {
        context: "podcast-host",
        visible: true,
        order: 3,
        translations: { es: { title: "Host", stats: [] } },
      },
    ]);
    blank.podcastHost.enabled = false;
    expect(toUpsertPersonBody(blank, LOCALES).roles).toEqual([]);
  });
});

describe("toUpsertPersonBody", () => {
  test("round trips: the unedited form reproduces the profile, preacher role included", () => {
    const body = toUpsertPersonBody(toPersonFormValues(person, LOCALES), LOCALES);
    expect(body.roles).toEqual([person.roles[0], person.roles[1]]);
    expect(body.translations).toEqual({
      es: { bio: "Sirve desde 2010." },
      en: { bio: null },
      pt: { bio: null },
    });
  });

  test("trims the name, nulls blank text and drops empty titles", () => {
    const values = toPersonFormValues(null, LOCALES);
    values.name = "  Luis  ";
    values.bios.es = "   ";
    values.team = { ...values.team, enabled: true, titles: { es: " Diácono ", en: "", pt: "  " } };
    const body = toUpsertPersonBody(values, LOCALES);
    expect(body.name).toBe("Luis");
    expect(body.translations.es).toEqual({ bio: null });
    expect(body.roles).toEqual([
      {
        context: "team",
        visible: true,
        order: 0,
        translations: { es: { title: "Diácono", stats: [] } },
      },
    ]);
  });

  test("switching the team role off removes it but the other roles stay", () => {
    const values = toPersonFormValues(person, LOCALES);
    values.team.enabled = false;
    expect(toUpsertPersonBody(values, LOCALES).roles).toEqual([person.roles[1]]);
  });

  test("a role switched on without any title is kept, with no translations", () => {
    const values = toPersonFormValues(person, LOCALES);
    values.team.titles = { es: "", en: "", pt: "" };
    values.blogAuthor.enabled = true;
    expect(toUpsertPersonBody(values, LOCALES).roles).toEqual([
      { ...person.roles[0], translations: {} },
      { context: "blog-author", visible: true, order: 0, translations: {} },
      person.roles[1],
    ]);
  });

  test("switching the preacher role off removes it; switching it on adds it", () => {
    const values = toPersonFormValues(person, LOCALES);
    values.preacher.enabled = false;
    expect(toUpsertPersonBody(values, LOCALES).roles.map((role) => role.context)).toEqual(["team"]);
    const blank = toPersonFormValues(null, LOCALES);
    blank.preacher = {
      ...blank.preacher,
      enabled: true,
      visible: false,
      order: "4",
      titles: { es: " Orador " },
    };
    expect(toUpsertPersonBody(blank, LOCALES).roles).toEqual([
      {
        context: "preacher",
        visible: false,
        order: 4,
        translations: { es: { title: "Orador", stats: [] } },
      },
    ]);
  });

  test("the blog author role is edited apart and keeps stats by language", () => {
    const stats = [{ label: "Años", value: "12" }];
    const withAuthor: PersonProfileDto = {
      ...person,
      roles: [
        ...person.roles,
        {
          context: "blog-author",
          visible: true,
          order: 2,
          translations: { es: { title: "Autora", stats } },
        },
      ],
    };
    const values = toPersonFormValues(withAuthor, LOCALES);
    expect(values.blogAuthor).toMatchObject({ order: "2", titles: { es: "Autora" } });
    expect(values.blogAuthor.stats.es).toEqual(stats);
    const body = toUpsertPersonBody(values, LOCALES);
    expect(body.roles).toEqual([withAuthor.roles[0], withAuthor.roles[2], withAuthor.roles[1]]);
  });

  test("blank stat rows are dropped, the rest trimmed; a stat-less title sends none", () => {
    const values = toPersonFormValues(null, LOCALES);
    values.blogAuthor.enabled = true;
    values.blogAuthor.titles = { es: "Autor", en: "Author", pt: "" };
    values.blogAuthor.stats = {
      es: [
        { label: " Años ", value: " 12 " },
        { label: " ", value: "" },
      ],
      en: [],
      pt: [{ label: "x", value: "y" }],
    };
    const [role] = toUpsertPersonBody(values, LOCALES).roles;
    expect(role?.context).toBe("blog-author");
    expect(role?.translations.es?.stats).toEqual([{ label: "Años", value: "12" }]);
    expect(role?.translations.en?.stats).toEqual([]);
    expect(role?.translations.pt).toBeUndefined();
  });

  test("a team role with stats keeps them on save; a blog role the person lacks is not sent", () => {
    const stats = [{ label: "Años", value: "12" }];
    const withStats: PersonProfileDto = {
      ...person,
      roles: [
        {
          context: "team",
          visible: true,
          order: 1,
          translations: { es: { title: "Pastora", stats } },
        },
      ],
    };
    const body = toUpsertPersonBody(toPersonFormValues(withStats, LOCALES), LOCALES);
    expect(body.roles[0]?.translations.es?.stats).toEqual(stats);
    expect(body.roles.some((role) => role.context === "blog-author")).toBe(false);
  });

  test("sends the photo id and the linked user", () => {
    const values = toPersonFormValues(person, LOCALES);
    values.userId = ID;
    expect(toUpsertPersonBody(values, LOCALES)).toMatchObject({ photoId: null, userId: ID });
  });
});

describe("roles without a form section", () => {
  test("the devotional author role is sent back untouched; the ministry leader one is not sent", () => {
    const devotionalAuthor = {
      context: "devotional-author",
      visible: true,
      order: 0,
      translations: { es: { title: "Autora", stats: [] } },
    } as const;
    const withOthers: PersonProfileDto = {
      ...person,
      roles: [
        ...person.roles,
        devotionalAuthor,
        { context: "ministry-leader", visible: true, order: 0, translations: {} },
      ],
    };
    const body = toUpsertPersonBody(toPersonFormValues(withOthers, LOCALES), LOCALES);
    expect(body.roles).toEqual([...person.roles, devotionalAuthor]);
  });
});

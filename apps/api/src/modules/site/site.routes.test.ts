import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  grant,
  PERMISSIONS,
  PRIVACY_PAGE_SLUG,
  type SiteSettingsDto,
  siteSettingsDto,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import { createFixtures } from "../../../test/support/fixtures";
import { getAuth } from "../../core/auth";
import { resolveOrganizationId } from "../../core/tenancy";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);

const SEO_EN = "English description (site test)";
const SEO_ES = "Descripción en español (site test)";
const DISABLED_LOCALE = "fr";

let organizationId = "";
let editorCookie = "";
let viewerCookie = "";
let originalSettings: Awaited<
  ReturnType<typeof db.siteSettings.findFirstOrThrow>
>;
let originalTranslations: Awaited<
  ReturnType<typeof db.siteSettingsTranslation.findMany>
> = [];

beforeAll(async () => {
  organizationId = await resolveOrganizationId();
  originalSettings = await db.siteSettings.findFirstOrThrow({
    where: { organizationId },
  });
  originalTranslations = await db.siteSettingsTranslation.findMany({
    where: { siteSettingsId: originalSettings.id },
  });
  const auth = getAuth();
  editorCookie = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "site-editor", [
      grant(PERMISSIONS.site.view),
      grant(PERMISSIONS.site.edit),
    ]),
  );
  viewerCookie = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "site-viewer", [
      grant(PERMISSIONS.site.view),
    ]),
  );
});

afterAll(async () => {
  // Put the shared row back exactly as the test found it.
  const {
    id,
    organizationId: _org,
    createdAt: _c,
    ...columns
  } = originalSettings;
  await db.siteSettings.update({
    where: { id },
    data: {
      ...columns,
      updatedAt: originalSettings.updatedAt,
      sectionStatuses: columns.sectionStatuses as Prisma.InputJsonValue,
    },
  });
  await db.siteSettingsTranslation.deleteMany({
    where: { siteSettingsId: id },
  });
  await db.siteSettingsTranslation.createMany({ data: originalTranslations });
  await fixtures.cleanup();
});

async function currentSettings(): Promise<SiteSettingsDto> {
  const res = await call("GET", "/site/settings", { cookie: editorCookie });
  expect(res.status).toBe(200);
  return (await res.json()) as SiteSettingsDto;
}

function patch(body: unknown, cookie = editorCookie): Promise<Response> {
  return call("PATCH", "/site/settings", { cookie, body });
}

describe("GET /site/settings", () => {
  test("returns the admin view with the version, the full section map and the locales", async () => {
    const settings = await currentSettings();
    expect(() => siteSettingsDto.parse(settings)).not.toThrow();
    expect(Object.keys(settings.sections).sort()).toEqual([
      "blog",
      "calendar",
      "ministries",
      "newsletter",
      "podcasts",
      "sermons",
      "visit",
    ]);
    expect(settings.locales).toContain(settings.defaultLocale);
    // The CRM edits dates (announcement periods) in this zone.
    expect(
      () => new Intl.DateTimeFormat("en", { timeZone: settings.timezone }),
    ).not.toThrow();
  });

  test("site:view alone reads", async () => {
    const res = await call("GET", "/site/settings", { cookie: viewerCookie });
    expect(res.status).toBe(200);
  });
});

describe("PATCH /site/settings", () => {
  test("a body without version is a 400", async () => {
    expect((await patch({ subtitle: "x" })).status).toBe(400);
  });

  test("site:view cannot patch", async () => {
    const { version } = await currentSettings();
    expect((await patch({ version }, viewerCookie)).status).toBe(403);
  });

  test("a stale version is a 409 stale_version and changes nothing", async () => {
    const before = await currentSettings();
    const res = await patch({
      version: before.version + 100,
      subtitle: "never saved",
    });
    expect(res.status).toBe(409);
    expect(((await res.json()) as { code: string }).code).toBe("stale_version");
    expect(await currentSettings()).toEqual(before);
  });

  test("saves, bumps the version and audits with the request id", async () => {
    const before = await currentSettings();
    const res = await patch({
      version: before.version,
      subtitle: "Subtitle (site test)",
      sections: { blog: "maintenance" },
      translations: { en: { seoDescription: SEO_EN } },
    });
    expect(res.status).toBe(200);
    const after = (await res.json()) as SiteSettingsDto;
    expect(after.version).toBe(before.version + 1);
    expect(after.subtitle).toBe("Subtitle (site test)");
    expect("serviceTimes" in after).toBe(false);
    // The map is replaced as a whole: keys that were left out are active again.
    expect(after.sections.blog).toBe("maintenance");
    expect(after.sections.visit).toBe("active");
    // Left out of the map: it goes back to its initial status, which is off.
    expect(after.sections.newsletter).toBe("outOfService");
    expect(after.translations.en?.seoDescription).toBe(SEO_EN);

    const rows = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "site.settingsUpdated",
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.entityId).toBe(originalSettings.id);
    expect(JSON.stringify(rows[0])).toContain("Subtitle (site test)");
  });

  test("translations replace only the locales sent", async () => {
    const before = await currentSettings();
    const defaultLocale = before.defaultLocale;
    const res = await patch({
      version: before.version,
      translations: { [defaultLocale]: { seoDescription: SEO_ES } },
    });
    expect(res.status).toBe(200);
    const after = (await res.json()) as SiteSettingsDto;
    expect(after.translations[defaultLocale]?.seoDescription).toBe(SEO_ES);
    for (const [locale, translation] of Object.entries(before.translations)) {
      if (locale === defaultLocale) continue;
      expect(after.translations[locale]).toEqual(translation);
    }
  });

  test("a locale the organization does not use is a 400", async () => {
    const before = await currentSettings();
    const res = await patch({
      version: before.version,
      translations: { [DISABLED_LOCALE]: { seoDescription: "no" } },
    });
    expect(res.status).toBe(400);
    expect((await currentSettings()).version).toBe(before.version);
  });

  test("service times are no longer editable here: they come from the calendar", async () => {
    const { version } = await currentSettings();
    const res = await patch({
      version,
      serviceTimes: [
        { kind: "worship", weekday: 0, start: "10:00", end: null },
      ],
    });
    expect(res.status).toBe(400);
  });
});

describe("newsletter section and public address", () => {
  const setSections = async (sections: Record<string, string>) => {
    const { version } = await currentSettings();
    return patch({ version, sections });
  };

  async function publishPrivacyPage(): Promise<string> {
    const author = await db.user.findFirstOrThrow({
      where: { userRoles: { some: { role: { organizationId } } } },
    });
    const page = await db.simplePage.create({ data: { organizationId } });
    await db.contentRevision.create({
      data: {
        organizationId,
        contentType: "SIMPLE_PAGE",
        entityId: page.id,
        number: 1,
        state: "PUBLISHED",
        snapshot: {
          translations: {
            es: {
              title: "Privacidad",
              slug: PRIVACY_PAGE_SLUG,
              body: { type: "doc", content: [] },
            },
          },
        },
        authorId: author.id,
        publishedAt: new Date(),
      },
    });
    return page.id;
  }

  test("turning it on without the privacy page live is a 409 privacy_policy_required and changes nothing", async () => {
    expect((await setSections({ newsletter: "outOfService" })).status).toBe(
      200,
    );
    const before = await currentSettings();
    const res = await setSections({ newsletter: "active" });
    expect(res.status).toBe(409);
    expect(((await res.json()) as { code: string }).code).toBe(
      "privacy_policy_required",
    );
    expect(await currentSettings()).toEqual(before);
    // Leaving it off, or putting it in maintenance, never asks.
    expect((await setSections({ blog: "maintenance" })).status).toBe(200);
  });

  test("with the privacy page live it turns on, and a save that does not change it never asks again", async () => {
    const pageId = await publishPrivacyPage();
    try {
      expect((await setSections({ newsletter: "active" })).status).toBe(200);
      expect((await currentSettings()).sections.newsletter).toBe("active");
    } finally {
      await db.contentRevision.updateMany({
        where: { entityId: pageId },
        data: { state: "PAUSED" },
      });
    }
    // The page is paused now, but the section was already on: this save is not a turn on.
    expect((await setSections({ newsletter: "active" })).status).toBe(200);
    expect((await setSections({ newsletter: "outOfService" })).status).toBe(
      200,
    );
    // Back to off, with the page paused: turning it on is refused again.
    expect((await setSections({ newsletter: "active" })).status).toBe(409);
    await db.contentRevision
      .deleteMany({ where: { entityId: pageId } })
      .catch(() => undefined);
    await db.simplePage
      .deleteMany({ where: { id: pageId } })
      .catch(() => undefined);
  });

  test("the public address accepts an origin and refuses a path or another scheme", async () => {
    const { version } = await currentSettings();
    const ok = await patch({
      version,
      publicSiteUrl: "https://elancla.example",
    });
    expect(ok.status).toBe(200);
    expect(((await ok.json()) as SiteSettingsDto).publicSiteUrl).toBe(
      "https://elancla.example",
    );
    const next = (await currentSettings()).version;
    for (const bad of [
      "https://elancla.example/blog",
      "ftp://elancla.example",
      "not a url",
    ]) {
      expect((await patch({ version: next, publicSiteUrl: bad })).status).toBe(
        400,
      );
    }
    const cleared = await patch({ version: next, publicSiteUrl: null });
    expect(
      ((await cleared.json()) as SiteSettingsDto).publicSiteUrl,
    ).toBeNull();
  });
});

describe("maintenance preview key", () => {
  const KEY = "vista-previa-test";

  async function previewAccess(path: string, body: unknown): Promise<Response> {
    const slug = (
      await db.organization.findUniqueOrThrow({
        where: { id: organizationId },
        select: { slug: true },
      })
    ).slug;
    const { key: siteKey } = await fixtures.createSiteKey(organizationId);
    return call("POST", `/public/v1/${slug}/preview-access${path}`, {
      body,
      headers: { Authorization: `Bearer ${siteKey}` },
    });
  }

  test("is stored as a hash, traded for a token and revoked by a new key", async () => {
    const { version } = await currentSettings();
    const set = await patch({ version, maintenancePreviewKey: KEY });
    expect(set.status).toBe(200);
    const after = (await set.json()) as SiteSettingsDto;
    expect(after.hasMaintenancePreviewKey).toBe(true);
    expect(JSON.stringify(after)).not.toContain(KEY);

    expect((await previewAccess("", { key: "wrong-key" })).status).toBe(403);
    const granted = await previewAccess("", { key: KEY });
    expect(granted.status).toBe(200);
    const { token } = (await granted.json()) as { token: string };
    expect((await previewAccess("/check", { token })).status).toBe(204);

    const cleared = await patch({
      version: after.version,
      maintenancePreviewKey: null,
    });
    expect(
      ((await cleared.json()) as SiteSettingsDto).hasMaintenancePreviewKey,
    ).toBe(false);
    expect((await previewAccess("/check", { token })).status).toBe(403);
  });

  test("a short key is rejected", async () => {
    const { version } = await currentSettings();
    expect(
      (await patch({ version, maintenancePreviewKey: "corta" })).status,
    ).toBe(400);
  });
});

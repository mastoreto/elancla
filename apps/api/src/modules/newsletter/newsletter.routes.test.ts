import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  grant,
  type NewsletterIssueDto,
  type NewsletterSubscriberListDto,
  PERMISSIONS,
  type SendNewsletterIssueResponse,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import { createFixtures } from "../../../test/support/fixtures";
import {
  createRecordingMailer,
  type RecordingMailer,
} from "../../../test/support/recordingMailer";
import { getAuth } from "../../core/auth";
import { getApiEnv } from "../../core/env";
import { type Mailer, setMailerForTests } from "../../core/mail";
import { getStorageEnv } from "../../core/storage";
import { resolveOrganizationId } from "../../core/tenancy";
import { verifyUnsubscribeToken } from "./domain";
import { purgePendingSubscribers } from "./useCases";
import { setSendPauseForTests } from "./useCases/sendNewsletterIssue";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const RUN = crypto.randomUUID().slice(0, 8);
const UNKNOWN_ID = "01900000-0000-7000-8000-000000000000";
const DAY_MS = 24 * 60 * 60 * 1000;

let organizationId = "";
let userId = "";
let admin = "";
let adminEmail = "";
let viewer = "";
let creator = "";
let publisher = "";
let deleter = "";
let originalPublicSiteUrl: string | null = null;

let mailer: RecordingMailer;
/** Addresses the wrapper refuses to deliver to, to prove a failure leaves the rest sent. */
const failingAddresses = new Set<string>();
const subscriberIds: string[] = [];
const issueIds: string[] = [];
const postIds: string[] = [];

const doc = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});
const translations = (subject: string) => ({
  es: { subject, body: doc(`Cuerpo ${subject}`) },
  en: { subject: `${subject} EN`, body: doc(`Body ${subject}`) },
});

const json = async <Shape>(res: Response): Promise<Shape> =>
  (await res.json()) as Shape;

async function createSubscriber(
  status: "PENDING" | "CONFIRMED" | "UNSUBSCRIBED",
  extra: { locale?: string; name?: string; consentAt?: Date } = {},
): Promise<{ id: string; email: string }> {
  const email = fixtures.uniqueEmail(`nl-${status.toLowerCase()}`);
  const now = new Date();
  const row = await db.newsletterSubscriber.create({
    data: {
      organizationId,
      email,
      name: extra.name ?? null,
      locale: extra.locale ?? "es",
      status,
      consentVersion: "2026-12",
      consentSource: "/blog",
      consentAt: extra.consentAt ?? now,
      confirmedAt: status === "CONFIRMED" ? now : null,
      unsubscribedAt: status === "UNSUBSCRIBED" ? now : null,
    },
  });
  subscriberIds.push(row.id);
  return { id: row.id, email };
}

/** A post as the editorial workflow leaves it once it is live (or paused). */
async function createPost(state: "PUBLISHED" | "PAUSED" = "PUBLISHED") {
  const slug = `nl-${RUN}-${crypto.randomUUID().slice(0, 6)}`;
  const post = await db.post.create({
    data: { organizationId, firstLiveAt: new Date("2026-03-04T15:00:00Z") },
  });
  postIds.push(post.id);
  await db.contentRevision.create({
    data: {
      organizationId,
      contentType: "BLOG_POST",
      entityId: post.id,
      number: 1,
      state,
      snapshot: {
        translations: {
          es: {
            title: `Título ${slug}`,
            slug,
            excerpt: `Extracto ${slug}`,
            body: {
              type: "doc",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Texto" }],
                },
              ],
            },
            tags: [],
          },
          en: {
            title: `Title ${slug}`,
            slug: `${slug}-en`,
            excerpt: `Excerpt ${slug}`,
            body: {
              type: "doc",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Text" }],
                },
              ],
            },
            tags: [],
          },
        },
        authorProfileId: crypto.randomUUID(),
        categoryId: crypto.randomUUID(),
        featured: false,
        relatedPostIds: [],
        cover: { kind: "design", glyph: "anchor", tint: "paper" },
        writtenAt: "2026-03-01",
      },
      authorId: userId,
      publishedAt: state === "PAUSED" ? null : new Date(),
    },
  });
  return { id: post.id, slug };
}

async function createIssue(
  body: { postIds?: string[]; subject?: string } = {},
): Promise<NewsletterIssueDto> {
  const res = await call("POST", "/content/newsletter/issues", {
    cookie: admin,
    body: {
      postIds: body.postIds ?? [],
      translations: translations(body.subject ?? `Envío ${RUN}`),
    },
  });
  expect(res.status).toBe(201);
  const issue = await json<NewsletterIssueDto>(res);
  issueIds.push(issue.id);
  return issue;
}

const send = (issue: NewsletterIssueDto, cookie = admin) =>
  call("POST", `/content/newsletter/issues/${issue.id}/send`, {
    cookie,
    body: { version: issue.version },
  });
const getIssue = async (id: string): Promise<NewsletterIssueDto> =>
  json(
    await call("GET", `/content/newsletter/issues/${id}`, { cookie: admin }),
  );
const mailsTo = (email: string) =>
  mailer.sent.filter((message) => message.to === email);

beforeAll(async () => {
  organizationId = await resolveOrganizationId();
  const auth = getAuth();
  adminEmail = await fixtures.passwordUser(auth, "nl-admin", ["admin"]);
  admin = await fixtures.signIn(auth, adminEmail);
  userId = (await db.user.findUniqueOrThrow({ where: { email: adminEmail } }))
    .id;
  const grid = async (
    label: string,
    ...permissions: (typeof PERMISSIONS.newsletter)[keyof typeof PERMISSIONS.newsletter][]
  ) =>
    fixtures.signIn(
      auth,
      await fixtures.passwordUser(
        auth,
        label,
        permissions.map((permission) => grant(permission)),
      ),
    );
  viewer = await grid("nl-viewer", PERMISSIONS.newsletter.view);
  creator = await grid(
    "nl-creator",
    PERMISSIONS.newsletter.view,
    PERMISSIONS.newsletter.create,
    PERMISSIONS.newsletter.edit,
  );
  publisher = await grid(
    "nl-publisher",
    PERMISSIONS.newsletter.view,
    PERMISSIONS.newsletter.publish,
  );
  deleter = await grid(
    "nl-deleter",
    PERMISSIONS.newsletter.view,
    PERMISSIONS.newsletter.delete,
  );

  // The links need the public address; whatever the church had is put back afterwards.
  const settings = await db.siteSettings.findFirstOrThrow({
    where: { organizationId },
  });
  originalPublicSiteUrl = settings.publicSiteUrl;
  await db.siteSettings.update({
    where: { id: settings.id },
    data: { publicSiteUrl: "https://web.nl-test.example.test" },
  });

  setSendPauseForTests(0);
  mailer = createRecordingMailer();
  const failing: Mailer = {
    async send(message) {
      if (failingAddresses.has(message.to)) throw new Error("SMTP refused");
      await mailer.send(message);
    },
  };
  setMailerForTests(failing);
});

afterAll(async () => {
  setMailerForTests(undefined);
  setSendPauseForTests(undefined);
  await db.siteSettings.updateMany({
    where: { organizationId },
    data: { publicSiteUrl: originalPublicSiteUrl },
  });
  await db.newsletterIssue.deleteMany({ where: { id: { in: issueIds } } });
  await db.newsletterSubscriber.deleteMany({
    where: { id: { in: subscriberIds } },
  });
  await db.post.deleteMany({ where: { id: { in: postIds } } });
  await fixtures.cleanup();
});

describe("issues", () => {
  test("a draft is created, listed, read, replaced with its version and deleted", async () => {
    const created = await createIssue({ subject: `CRUD ${RUN}` });
    expect(created).toMatchObject({
      status: "DRAFT",
      version: 1,
      postIds: [],
      recipients: { delivered: 0 },
      sentAt: null,
    });
    expect(Object.keys(created.translations).sort()).toEqual(["en", "es"]);

    const list = await json<{ items: NewsletterIssueDto[] }>(
      await call("GET", "/content/newsletter/issues", { cookie: viewer }),
    );
    expect(list.items.map((item) => item.id)).toContain(created.id);

    const patched = await call(
      "PATCH",
      `/content/newsletter/issues/${created.id}`,
      {
        cookie: creator,
        body: {
          version: 1,
          postIds: [],
          translations: translations(`Editado ${RUN}`),
        },
      },
    );
    expect(patched.status).toBe(200);
    const after = await json<NewsletterIssueDto>(patched);
    expect(after.version).toBe(2);
    expect(after.translations.es?.subject).toBe(`Editado ${RUN}`);

    const stale = await call(
      "PATCH",
      `/content/newsletter/issues/${created.id}`,
      {
        cookie: creator,
        body: { version: 1, postIds: [], translations: translations("Otro") },
      },
    );
    expect(stale.status).toBe(409);
    expect((await json<{ code: string }>(stale)).code).toBe("stale_version");

    expect(
      (
        await call("DELETE", `/content/newsletter/issues/${created.id}`, {
          cookie: creator,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await call("DELETE", `/content/newsletter/issues/${created.id}`, {
          cookie: deleter,
        })
      ).status,
    ).toBe(204);
    expect(
      (
        await call("GET", `/content/newsletter/issues/${created.id}`, {
          cookie: viewer,
        })
      ).status,
    ).toBe(404);
  });

  test("a body without the default language, with a language that is not enabled or with a stranger's post is a 400", async () => {
    const send400 = (body: unknown) =>
      call("POST", "/content/newsletter/issues", { cookie: creator, body });
    const onlyEnglish = await send400({
      translations: { en: translations("x").en },
    });
    expect(onlyEnglish.status).toBe(400);
    expect(
      (
        await send400({
          translations: { ...translations("x"), fr: translations("x").es },
        })
      ).status,
    ).toBe(400);
    const stranger = await send400({
      postIds: [UNKNOWN_ID],
      translations: translations("x"),
    });
    expect(stranger.status).toBe(400);
    expect((await json<{ code: string }>(stranger)).code).toBe("invalid_post");
    expect(
      (
        await call("POST", "/content/newsletter/issues", {
          cookie: viewer,
          body: {},
        })
      ).status,
    ).toBe(403);
  });

  test("the preview renders the email of a language, and a language that is not enabled is a 400", async () => {
    const post = await createPost();
    const issue = await createIssue({
      postIds: [post.id],
      subject: `Preview ${RUN}`,
    });
    const es = await call(
      "GET",
      `/content/newsletter/issues/${issue.id}/preview?locale=es`,
      { cookie: creator },
    );
    expect(es.status).toBe(200);
    const spanish = await json<{ subject: string; html: string }>(es);
    expect(spanish.subject).toBe(`Preview ${RUN}`);
    expect(spanish.html).toContain(`Título ${post.slug}`);
    expect(spanish.html).toContain(
      `https://web.nl-test.example.test/blog/2026/03/04/${post.slug}`,
    );
    const en = await json<{ subject: string; html: string }>(
      await call(
        "GET",
        `/content/newsletter/issues/${issue.id}/preview?locale=en`,
        { cookie: creator },
      ),
    );
    expect(en.subject).toBe(`Preview ${RUN} EN`);
    expect(en.html).toContain(
      `https://web.nl-test.example.test/en/blog/2026/03/04/${post.slug}-en`,
    );
    expect(
      (
        await call(
          "GET",
          `/content/newsletter/issues/${issue.id}/preview?locale=fr`,
          { cookie: creator },
        )
      ).status,
    ).toBe(400);
  });

  test("a test goes to the email of the session, says [Prueba] and records no delivery", async () => {
    const issue = await createIssue({ subject: `Test ${RUN}` });
    const res = await call(
      "POST",
      `/content/newsletter/issues/${issue.id}/test`,
      {
        cookie: admin,
        body: { locale: "es" },
      },
    );
    expect(res.status).toBe(204);
    const [mail] = mailsTo(adminEmail).filter((message) =>
      message.subject.includes(`Test ${RUN}`),
    );
    expect(mail?.subject).toBe(`[Prueba] Test ${RUN}`);
    expect(
      await db.newsletterDelivery.count({ where: { issueId: issue.id } }),
    ).toBe(0);
    expect((await getIssue(issue.id)).status).toBe("DRAFT");
  });
});

describe("send", () => {
  test("goes to each confirmed subscriber in their language, never to pending or unsubscribed ones, with List-Unsubscribe", async () => {
    const spanish = await createSubscriber("CONFIRMED", {
      locale: "es",
      name: "Sofía",
    });
    const english = await createSubscriber("CONFIRMED", { locale: "en" });
    const portuguese = await createSubscriber("CONFIRMED", { locale: "pt" });
    const pending = await createSubscriber("PENDING");
    const gone = await createSubscriber("UNSUBSCRIBED");
    const post = await createPost();
    const issue = await createIssue({
      postIds: [post.id],
      subject: `Send ${RUN}`,
    });

    const res = await send(issue, publisher);
    expect(res.status).toBe(200);
    const result = await json<SendNewsletterIssueResponse>(res);
    expect(result.failed).toBe(0);
    expect(result.issue.status).toBe("SENT");
    expect(result.issue.sentAt).not.toBeNull();

    expect(mailsTo(pending.email)).toHaveLength(0);
    expect(mailsTo(gone.email)).toHaveLength(0);
    const [toSpanish] = mailsTo(spanish.email);
    const [toEnglish] = mailsTo(english.email);
    const [toPortuguese] = mailsTo(portuguese.email);
    expect(toSpanish?.subject).toBe(`Send ${RUN}`);
    expect(toSpanish?.text).toContain("Hola, Sofía");
    expect(toSpanish?.text).toContain(`Título ${post.slug}`);
    expect(toEnglish?.subject).toBe(`Send ${RUN} EN`);
    expect(toEnglish?.text).toContain(`Title ${post.slug}`);
    // The issue has no Portuguese text: that subscriber gets the default language.
    expect(toPortuguese?.subject).toBe(`Send ${RUN}`);

    const header = toSpanish?.headers?.["List-Unsubscribe"] ?? "";
    expect(toSpanish?.headers?.["List-Unsubscribe-Post"]).toBe(
      "List-Unsubscribe=One-Click",
    );
    expect(header).toStartWith(
      "<https://web.nl-test.example.test/api/newsletter/unsubscribe?token=",
    );
    const token = decodeURIComponent(header.match(/token=([^>]+)>/)?.[1] ?? "");
    expect(
      verifyUnsubscribeToken(getApiEnv().NEWSLETTER_TOKEN_SECRET, token),
    ).toBe(spanish.id);

    const deliveries = await db.newsletterDelivery.findMany({
      where: { issueId: issue.id },
    });
    expect(deliveries.map((row) => row.subscriberId)).toEqual(
      expect.arrayContaining([spanish.id, english.id, portuguese.id]),
    );
    expect(deliveries.map((row) => row.subscriberId)).not.toContain(pending.id);
  });

  test("a failure leaves it SENDING and a retry mails only who is missing, with no duplicates", async () => {
    const lucky = await createSubscriber("CONFIRMED");
    const unlucky = await createSubscriber("CONFIRMED");
    const issue = await createIssue({ subject: `Retry ${RUN}` });
    failingAddresses.add(unlucky.email);

    const first = await json<SendNewsletterIssueResponse>(await send(issue));
    expect(first.failed).toBeGreaterThanOrEqual(1);
    expect(first.issue.status).toBe("SENDING");
    expect(first.issue.recipients.pending).toBeGreaterThanOrEqual(1);
    expect(mailsTo(lucky.email)).toHaveLength(1);
    expect(mailsTo(unlucky.email)).toHaveLength(0);

    // A resume uses the version the issue has now (it left DRAFT), and cannot be sent from a stale one.
    expect((await send(issue)).status).toBe(409);
    failingAddresses.delete(unlucky.email);
    const resumed = await json<SendNewsletterIssueResponse>(
      await send(first.issue),
    );
    expect(resumed.failed).toBe(0);
    expect(resumed.issue.status).toBe("SENT");
    expect(mailsTo(lucky.email)).toHaveLength(1);
    expect(mailsTo(unlucky.email)).toHaveLength(1);

    // Once sent, sending again is refused: nobody gets it twice.
    const again = await send(resumed.issue);
    expect(again.status).toBe(409);
    expect((await json<{ code: string }>(again)).code).toBe(
      "issue_already_sent",
    );
    expect(mailsTo(lucky.email)).toHaveLength(1);
  });

  test("two resumes at once mail each missing subscriber only once", async () => {
    const blocker = await createSubscriber("CONFIRMED");
    const missing = await createSubscriber("CONFIRMED");
    const issue = await createIssue({ subject: `Race ${RUN}` });
    failingAddresses.add(blocker.email);
    failingAddresses.add(missing.email);
    const first = await json<SendNewsletterIssueResponse>(await send(issue));
    expect(first.issue.status).toBe("SENDING");
    failingAddresses.delete(blocker.email);
    failingAddresses.delete(missing.email);

    const [left, right] = await Promise.all([
      send(first.issue),
      send(first.issue),
    ]);
    expect(left.status).toBe(200);
    expect(right.status).toBe(200);
    expect(mailsTo(blocker.email)).toHaveLength(1);
    expect(mailsTo(missing.email)).toHaveLength(1);
  });

  test("a highlighted post that is no longer live blocks it with a 422 and sends nothing", async () => {
    const dead = await createPost("PAUSED");
    const recipient = await createSubscriber("CONFIRMED");
    const issue = await createIssue({
      postIds: [dead.id],
      subject: `Dead ${RUN}`,
    });
    const res = await send(issue);
    expect(res.status).toBe(422);
    expect((await json<{ code: string }>(res)).code).toBe("post_not_live");
    expect(mailsTo(recipient.email)).toHaveLength(0);
    expect((await getIssue(issue.id)).status).toBe("DRAFT");
  });

  test("a sent issue can no longer be edited or deleted", async () => {
    const issue = await createIssue({ subject: `Closed ${RUN}` });
    expect((await send(issue)).status).toBe(200);
    const sent = await getIssue(issue.id);
    const patch = await call(
      "PATCH",
      `/content/newsletter/issues/${issue.id}`,
      {
        cookie: creator,
        body: {
          version: sent.version,
          postIds: [],
          translations: translations("x"),
        },
      },
    );
    expect(patch.status).toBe(409);
    expect((await json<{ code: string }>(patch)).code).toBe("issue_not_draft");
    expect(
      (
        await call("DELETE", `/content/newsletter/issues/${issue.id}`, {
          cookie: deleter,
        })
      ).status,
    ).toBe(409);
  });

  test("sending needs the publish permission and the version the editor read", async () => {
    const issue = await createIssue({ subject: `Perm ${RUN}` });
    expect((await send(issue, creator)).status).toBe(403);
    const stale = await call(
      "POST",
      `/content/newsletter/issues/${issue.id}/send`,
      {
        cookie: publisher,
        body: { version: issue.version + 5 },
      },
    );
    expect(stale.status).toBe(409);
    expect((await json<{ code: string }>(stale)).code).toBe("stale_version");
  });
});

describe("subscribers", () => {
  test("the list carries totals per state and filters by state or by a piece of the email", async () => {
    const mine = await createSubscriber("CONFIRMED", { name: "Buscable" });
    await createSubscriber("PENDING");
    const all = await json<NewsletterSubscriberListDto>(
      await call("GET", "/content/newsletter/subscribers?limit=100", {
        cookie: viewer,
      }),
    );
    expect(all.counts.CONFIRMED).toBeGreaterThanOrEqual(1);
    expect(all.counts.PENDING).toBeGreaterThanOrEqual(1);
    const byTotal =
      all.counts.PENDING + all.counts.CONFIRMED + all.counts.UNSUBSCRIBED;
    expect(byTotal).toBeGreaterThanOrEqual(all.items.length);

    const confirmedOnly = await json<NewsletterSubscriberListDto>(
      await call(
        "GET",
        "/content/newsletter/subscribers?status=CONFIRMED&limit=100",
        { cookie: viewer },
      ),
    );
    expect(
      confirmedOnly.items.every((item) => item.status === "CONFIRMED"),
    ).toBe(true);
    // The filter does not change the totals.
    expect(confirmedOnly.counts).toEqual(all.counts);

    const found = await json<NewsletterSubscriberListDto>(
      await call(
        "GET",
        `/content/newsletter/subscribers?search=${encodeURIComponent(mine.email.slice(0, 18).toUpperCase())}`,
        { cookie: viewer },
      ),
    );
    expect(found.items.map((item) => item.id)).toContain(mine.id);
    expect(found.items[0]).not.toHaveProperty("confirmTokenHash");
  });

  test("unsubscribing is audited and needs edit; erasing needs delete and leaves no email in the trail", async () => {
    const target = await createSubscriber("CONFIRMED", {
      name: "Nombre Borrable",
    });
    expect(
      (
        await call(
          "POST",
          `/content/newsletter/subscribers/${target.id}/unsubscribe`,
          { cookie: viewer },
        )
      ).status,
    ).toBe(403);
    const off = await call(
      "POST",
      `/content/newsletter/subscribers/${target.id}/unsubscribe`,
      { cookie: creator },
    );
    expect(off.status).toBe(200);
    expect((await json<{ status: string }>(off)).status).toBe("UNSUBSCRIBED");

    expect(
      (
        await call("DELETE", `/content/newsletter/subscribers/${target.id}`, {
          cookie: creator,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await call("DELETE", `/content/newsletter/subscribers/${target.id}`, {
          cookie: deleter,
        })
      ).status,
    ).toBe(204);
    expect(
      await db.newsletterSubscriber.count({ where: { id: target.id } }),
    ).toBe(0);
    expect(
      (
        await call("DELETE", `/content/newsletter/subscribers/${target.id}`, {
          cookie: deleter,
        })
      ).status,
    ).toBe(404);

    const rows = await db.auditLog.findMany({ where: { entityId: target.id } });
    expect(rows.map((row) => row.action).sort()).toEqual([
      "newsletterSubscriber.deleted",
      "newsletterSubscriber.unsubscribed",
    ]);
    const trail = JSON.stringify(rows);
    expect(trail).not.toContain(target.email);
    expect(trail).not.toContain("Nombre Borrable");
  });

  test("erasing a subscriber removes their deliveries too", async () => {
    const target = await createSubscriber("CONFIRMED");
    const issue = await createIssue({ subject: `Erase ${RUN}` });
    await send(issue);
    expect(
      await db.newsletterDelivery.count({ where: { subscriberId: target.id } }),
    ).toBe(1);
    await call("DELETE", `/content/newsletter/subscribers/${target.id}`, {
      cookie: deleter,
    });
    expect(
      await db.newsletterDelivery.count({ where: { subscriberId: target.id } }),
    ).toBe(0);
  });
});

describe("purge", () => {
  test("deletes only the pending subscribers whose consent is over 30 days old", async () => {
    const stale = await createSubscriber("PENDING", {
      consentAt: new Date(Date.now() - 31 * DAY_MS),
    });
    const recent = await createSubscriber("PENDING", {
      consentAt: new Date(Date.now() - 29 * DAY_MS),
    });
    const oldConfirmed = await createSubscriber("CONFIRMED", {
      consentAt: new Date(Date.now() - 90 * DAY_MS),
    });
    const oldGone = await createSubscriber("UNSUBSCRIBED", {
      consentAt: new Date(Date.now() - 90 * DAY_MS),
    });

    const purged = await purgePendingSubscribers();
    expect(purged).toBeGreaterThanOrEqual(1);
    const left = await db.newsletterSubscriber.findMany({
      where: { id: { in: [stale.id, recent.id, oldConfirmed.id, oldGone.id] } },
      select: { id: true },
    });
    expect(left.map((row) => row.id).sort()).toEqual(
      [recent.id, oldConfirmed.id, oldGone.id].sort(),
    );
  });

  test("the cron route needs the secret", async () => {
    const stale = await createSubscriber("PENDING", {
      consentAt: new Date(Date.now() - 40 * DAY_MS),
    });
    expect((await call("GET", "/internal/newsletter/purge")).status).toBe(401);
    expect(
      (
        await call("GET", "/internal/newsletter/purge", {
          headers: { Authorization: "Bearer wrong" },
        })
      ).status,
    ).toBe(401);
    const ok = await call("GET", "/internal/newsletter/purge", {
      headers: { Authorization: `Bearer ${getStorageEnv().CRON_SECRET}` },
    });
    expect(ok.status).toBe(200);
    expect((await json<{ purged: number }>(ok)).purged).toBeGreaterThanOrEqual(
      1,
    );
    expect(
      await db.newsletterSubscriber.count({ where: { id: stale.id } }),
    ).toBe(0);
  });
});

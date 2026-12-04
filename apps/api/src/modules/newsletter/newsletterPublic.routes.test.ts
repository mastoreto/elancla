import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import { createFixtures } from "../../../test/support/fixtures";
import {
  createNewsletterWorld,
  type NewsletterWorld,
} from "../../../test/support/newsletterWorld";
import {
  createRecordingMailer,
  type RecordingMailer,
} from "../../../test/support/recordingMailer";
import { sha256Hex } from "../../core/crypto";
import { getApiEnv } from "../../core/env";
import { setMailerForTests } from "../../core/mail";
import { createUnsubscribeToken } from "./domain";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);

let world: NewsletterWorld;
let mailer: RecordingMailer;

const auth = () => ({ Authorization: `Bearer ${world.key}` });
const subscribe = (
  email: string,
  extra: Record<string, unknown> = {},
  headers: Record<string, string> = {},
) =>
  call("POST", `/public/v1/${world.slug}/newsletter/subscribe`, {
    headers: { ...auth(), ...headers },
    body: {
      email,
      locale: "es",
      consentVersion: "2026-12",
      source: "/blog",
      ip: "203.0.113.7",
      ...extra,
    },
  });
const postToken = (action: "confirm" | "unsubscribe", token: string) =>
  call("POST", `/public/v1/${world.slug}/newsletter/${action}`, {
    headers: auth(),
    body: { token },
  });

const mailsTo = (email: string) =>
  mailer.sent.filter((message) => message.to === email);
const tokenOf = (text: string): string => {
  const match = text.match(/token=([A-Za-z0-9_%-]+)/);
  if (!match?.[1]) throw new Error("The email carries no token link");
  return decodeURIComponent(match[1]);
};

beforeAll(async () => {
  world = await createNewsletterWorld(fixtures);
  mailer = createRecordingMailer();
  setMailerForTests(mailer);
});

afterAll(async () => {
  setMailerForTests(undefined);
  await world.cleanup();
  await fixtures.cleanup();
});

describe("POST newsletter/subscribe", () => {
  test("a new email becomes PENDING, records the consent and gets one confirmation link", async () => {
    const email = fixtures.uniqueEmail("new");
    const res = await subscribe(email.toUpperCase(), { name: " Ana " });
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ accepted: true });

    const row = await world.findSubscriber(email);
    expect(row).toMatchObject({
      status: "PENDING",
      name: "Ana",
      locale: "es",
      consentVersion: "2026-12",
      consentSource: "/blog",
      confirmedAt: null,
    });
    expect(row?.consentAt).toBeInstanceOf(Date);

    const [mail] = mailsTo(email);
    expect(mailsTo(email)).toHaveLength(1);
    expect(mail?.text).toContain(
      `${world.baseUrl}/newsletter/confirmar?token=`,
    );
    // Only the hash is stored, and it is the hash of the token in the link.
    expect(row?.confirmTokenHash).toBe(sha256Hex(tokenOf(mail?.text ?? "")));
    expect(row?.confirmTokenExpiresAt?.getTime()).toBeGreaterThan(
      Date.now() + 6 * 24 * 60 * 60 * 1000,
    );
  });

  test("the confirmation comes in the language of the subscriber", async () => {
    const email = fixtures.uniqueEmail("english");
    expect((await subscribe(email, { locale: "en" })).status).toBe(202);
    const [mail] = mailsTo(email);
    expect(mail?.subject).toStartWith("Confirm your subscription");
    expect(mail?.text).toContain(
      `${world.baseUrl}/en/newsletter/confirmar?token=`,
    );
  });

  test("a language the church does not use is stored as the default one", async () => {
    const email = fixtures.uniqueEmail("portuguese");
    expect((await subscribe(email, { locale: "pt" })).status).toBe(202);
    expect((await world.findSubscriber(email))?.locale).toBe("es");
  });

  test("repeating the request gives the same response for a new, pending, confirmed and unsubscribed email", async () => {
    const fresh = fixtures.uniqueEmail("same-new");
    const pending = (
      await world.createSubscriber({
        status: "PENDING",
        confirmSentAt: new Date(),
      })
    ).email;
    const confirmed = (await world.createSubscriber({ status: "CONFIRMED" }))
      .email;
    const unsubscribed = (
      await world.createSubscriber({ status: "UNSUBSCRIBED" })
    ).email;

    const answers: { status: number; body: unknown }[] = [];
    for (const email of [fresh, pending, confirmed, unsubscribed]) {
      const res = await subscribe(email);
      answers.push({ status: res.status, body: await res.json() });
    }
    for (const answer of answers) expect(answer).toEqual(answers[0] as object);

    // New: mail. Pending a minute ago: none. Confirmed: none, and still confirmed. Unsubscribed: starts again.
    expect(mailsTo(fresh)).toHaveLength(1);
    expect(mailsTo(pending)).toHaveLength(0);
    expect(mailsTo(confirmed)).toHaveLength(0);
    expect((await world.findSubscriber(confirmed))?.status).toBe("CONFIRMED");
    expect(mailsTo(unsubscribed)).toHaveLength(1);
    expect((await world.findSubscriber(unsubscribed))?.status).toBe("PENDING");
  });

  test("a pending subscriber whose last email is over ten minutes old gets a new token", async () => {
    const old = new Date(Date.now() - 11 * 60 * 1000);
    const { email } = await world.createSubscriber({
      status: "PENDING",
      confirmSentAt: old,
    });
    await subscribe(email);
    const row = await world.findSubscriber(email);
    expect(mailsTo(email)).toHaveLength(1);
    expect(row?.confirmSentAt?.getTime()).toBeGreaterThan(old.getTime());
    expect(row?.confirmTokenHash).toBe(
      sha256Hex(tokenOf(mailsTo(email)[0]?.text ?? "")),
    );
  });

  test("the audit trail keeps no email, address or browser of the subscriber", async () => {
    const email = fixtures.uniqueEmail("audited");
    expect((await subscribe(email, { name: "Nombre Secreto" })).status).toBe(
      202,
    );
    const row = await world.findSubscriber(email);
    const rows = await db.auditLog.findMany({
      where: { organizationId: world.organizationId, entityId: row?.id },
    });
    expect(rows.map((entry) => entry.action)).toEqual([
      "newsletterSubscriber.subscribed",
    ]);
    const serialized = JSON.stringify(rows);
    expect(serialized).not.toContain(email);
    expect(serialized).not.toContain("Nombre Secreto");
    expect(rows[0]?.ip).toBeNull();
    expect(rows[0]?.userAgent).toBeNull();
  });

  test("an invalid body is a 400 and a bad key a 401", async () => {
    expect((await subscribe("not-an-email")).status).toBe(400);
    expect(
      (await subscribe(fixtures.uniqueEmail("x"), { extra: 1 })).status,
    ).toBe(400);
    const res = await call(
      "POST",
      `/public/v1/${world.slug}/newsletter/subscribe`,
      {
        body: { email: "a@b.test" },
      },
    );
    expect(res.status).toBe(401);
  });

  test("with the section off, or no public address, it is a 409 and nothing is stored", async () => {
    const email = fixtures.uniqueEmail("off");
    await world.setSection("maintenance");
    const off = await subscribe(email);
    expect(off.status).toBe(409);
    expect(((await off.json()) as { code: string }).code).toBe(
      "newsletter_unavailable",
    );
    await world.setSection("active");

    await world.setPublicSiteUrl(null);
    expect((await subscribe(email)).status).toBe(409);
    await world.setPublicSiteUrl(world.baseUrl);

    expect(await world.findSubscriber(email)).toBeNull();
    expect(mailsTo(email)).toHaveLength(0);
  });

  test("the sixth request from the same address in ten minutes is a 429", async () => {
    const sameAddress = { "X-Forwarded-For": fixtures.uniqueIp() };
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 6; attempt += 1) {
      statuses.push(
        (await subscribe(fixtures.uniqueEmail("limit"), {}, sameAddress))
          .status,
      );
    }
    expect(statuses).toEqual([202, 202, 202, 202, 202, 429]);
  });
});

describe("POST newsletter/confirm", () => {
  async function pendingWithToken() {
    const email = fixtures.uniqueEmail("to-confirm");
    await subscribe(email);
    return { email, token: tokenOf(mailsTo(email)[0]?.text ?? "") };
  }

  test("the token of the email confirms, with no data in the answer, and twice is fine", async () => {
    const { email, token } = await pendingWithToken();
    const res = await postToken("confirm", token);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({});
    const row = await world.findSubscriber(email);
    expect(row?.status).toBe("CONFIRMED");
    expect(row?.confirmedAt).toBeInstanceOf(Date);
    expect((await postToken("confirm", token)).status).toBe(200);
  });

  test("an invented token or an expired one is a 410", async () => {
    const invented = await postToken("confirm", "inventado-0123456789");
    expect(invented.status).toBe(410);
    expect(((await invented.json()) as { code: string }).code).toBe(
      "invalid_token",
    );

    const { email, token } = await pendingWithToken();
    await db.newsletterSubscriber.updateMany({
      where: { organizationId: world.organizationId, email },
      data: { confirmTokenExpiresAt: new Date(Date.now() - 1000) },
    });
    expect((await postToken("confirm", token)).status).toBe(410);
    expect((await world.findSubscriber(email))?.status).toBe("PENDING");
  });

  test("the old link of someone who unsubscribed does not bring them back", async () => {
    const { email, token } = await pendingWithToken();
    await postToken("confirm", token);
    const row = await world.findSubscriber(email);
    await postToken(
      "unsubscribe",
      createUnsubscribeToken(
        getApiEnv().NEWSLETTER_TOKEN_SECRET,
        row?.id ?? "",
      ),
    );
    expect((await postToken("confirm", token)).status).toBe(410);
    expect((await world.findSubscriber(email))?.status).toBe("UNSUBSCRIBED");
  });
});

describe("POST newsletter/unsubscribe", () => {
  const tokenFor = (id: string) =>
    createUnsubscribeToken(getApiEnv().NEWSLETTER_TOKEN_SECRET, id);

  test("the token works without a session, answers with no data and is idempotent", async () => {
    const { id, email } = await world.createSubscriber({ status: "CONFIRMED" });
    const res = await postToken("unsubscribe", tokenFor(id));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({});
    expect(JSON.stringify(body)).not.toContain(email);
    const row = await world.findSubscriber(email);
    expect(row?.status).toBe("UNSUBSCRIBED");
    expect(row?.unsubscribedAt).toBeInstanceOf(Date);
    expect((await postToken("unsubscribe", tokenFor(id))).status).toBe(200);
  });

  test("an altered token, an unknown subscriber and another church's subscriber are all the same 410", async () => {
    const { id } = await world.createSubscriber({ status: "CONFIRMED" });
    const elsewhere = await db.newsletterSubscriber.findFirstOrThrow({
      where: { organizationId: { not: world.organizationId } },
    });
    const answers = [
      await postToken("unsubscribe", `${tokenFor(id).slice(0, -2)}xx`),
      await postToken("unsubscribe", tokenFor(crypto.randomUUID())),
      await postToken("unsubscribe", tokenFor(elsewhere.id)),
      await postToken("unsubscribe", "basura"),
    ];
    const bodies: unknown[] = [];
    for (const answer of answers) {
      expect(answer.status).toBe(410);
      const { requestId: _requestId, ...rest } =
        (await answer.json()) as Record<string, unknown>;
      bodies.push(rest);
    }
    for (const body of bodies) expect(body).toEqual(bodies[0] as object);
    const stillThere = await db.newsletterSubscriber.findUniqueOrThrow({
      where: { id: elsewhere.id },
    });
    expect(stillThere.status).toBe(elsewhere.status);
  });
});

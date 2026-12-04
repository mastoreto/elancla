import type { PrismaClient } from "../../src";
import { toJson } from "./seedHelpers";

const DEV_PUBLIC_SITE_URL = "http://localhost:4321";
const SEED_CONSENT_VERSION = "2026-12";
const SEED_CONSENT_SOURCE = "/blog";

/** Only a well-formed origin from the environment is stored; the dev web address otherwise. */
function publicSiteUrlFromEnv(): string {
  const value = process.env.PUBLIC_SITE_URL;
  if (!value) return DEV_PUBLIC_SITE_URL;
  try {
    return new URL(value).origin;
  } catch {
    return DEV_PUBLIC_SITE_URL;
  }
}

const SEED_SUBSCRIBERS = [
  {
    email: "pendiente@example.test",
    name: "Paula Pendiente",
    status: "PENDING",
  },
  {
    email: "confirmado@example.test",
    name: "Carlos Confirmado",
    status: "CONFIRMED",
  },
  { email: "baja@example.test", name: null, status: "UNSUBSCRIBED" },
] as const;

const SEED_ISSUE_SUBJECT = "Novedades de la iglesia";
const SEED_ISSUE_BODY = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hola, estas son las novedades del mes." },
      ],
    },
  ],
};

/** The public web address the newsletter links to (`PUBLIC_SITE_URL`); kept once it is set. */
export async function seedPublicSiteUrl(
  client: PrismaClient,
  organizationId: string,
): Promise<void> {
  await client.siteSettings.updateMany({
    where: { organizationId, publicSiteUrl: null },
    data: { publicSiteUrl: publicSiteUrlFromEnv() },
  });
}

/** Dev data: one subscriber per state and one draft issue. Idempotent. */
export async function seedNewsletter(
  client: PrismaClient,
  organizationId: string,
): Promise<void> {
  const now = new Date();
  for (const { email, name, status } of SEED_SUBSCRIBERS) {
    await client.newsletterSubscriber.upsert({
      where: { organizationId_email: { organizationId, email } },
      create: {
        organizationId,
        email,
        name,
        locale: "es",
        status,
        consentVersion: SEED_CONSENT_VERSION,
        consentSource: SEED_CONSENT_SOURCE,
        consentAt: now,
        confirmedAt: status === "PENDING" ? null : now,
        unsubscribedAt: status === "UNSUBSCRIBED" ? now : null,
      },
      update: {},
    });
  }

  const hasIssue = await client.newsletterIssue.count({
    where: { organizationId },
  });
  if (hasIssue > 0) return;
  await client.newsletterIssue.create({
    data: {
      organizationId,
      translations: {
        create: [
          {
            locale: "es",
            subject: SEED_ISSUE_SUBJECT,
            body: toJson(SEED_ISSUE_BODY),
          },
        ],
      },
    },
  });
}

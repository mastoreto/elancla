// Creates the accounts the Playwright suite needs (invitation + password sign-up), idempotently.
// Run it against the test database: bun --env-file=.env.test run --filter @ancla/api seed:e2e
import { db } from "@ancla/db";
import { auditSourceForCli } from "../../core/audit";
import { getAuth } from "../../core/auth";
import { resolveOrganizationId } from "../../core/tenancy";
import { issueInvitation } from "../../modules/identity/invitations/useCases";
import { ensureBibleVerses } from "../importBibleRv1909";
import {
  E2E_PASSWORD,
  E2E_USERS,
  type E2eCustomRole,
  type E2eUser,
} from "./e2eUsers";
import { ensureE2eSiteKey } from "./ensureE2eSiteKey";
import { ensureE2eYoutubeChannel } from "./ensureE2eYoutubeChannel";
import { resetE2eSermons } from "./resetE2eSermons";

async function resolveRoleIds(
  organizationId: string,
  roleKey: string | null,
): Promise<string[]> {
  if (roleKey === null) return [];
  const role = await db.role.findUnique({
    where: { organizationId_key: { organizationId, key: roleKey } },
    select: { id: true },
  });
  if (!role)
    throw new Error(
      `There is no seeded role "${roleKey}" (run db:seed first).`,
    );
  return [role.id];
}

async function ensureCustomRole(
  organizationId: string,
  { name, grants }: E2eCustomRole,
): Promise<string> {
  const existing = await db.role.findUnique({
    where: { organizationId_name: { organizationId, name } },
    select: { id: true },
  });
  if (existing) return existing.id;
  const created = await db.role.create({
    data: { organizationId, name, permissions: { create: grants } },
    select: { id: true },
  });
  return created.id;
}

async function ensureUser(
  organizationId: string,
  user: E2eUser,
): Promise<void> {
  const existing = await db.user.findUnique({
    where: { email: user.email },
    select: { id: true },
  });
  if (existing) {
    if (user.resetTwoFactor) {
      await db.twoFactor.deleteMany({ where: { userId: existing.id } });
      await db.user.update({
        where: { id: existing.id },
        data: { twoFactorEnabled: false },
      });
    }
    return;
  }
  await issueInvitation({
    organizationId,
    email: user.email,
    roleIds: user.customRole
      ? [await ensureCustomRole(organizationId, user.customRole)]
      : await resolveRoleIds(organizationId, user.roleKey),
    ministryIds: [],
    invitedById: null,
    audit: auditSourceForCli(organizationId),
  });
  await getAuth().api.signUpEmail({
    body: { email: user.email, password: E2E_PASSWORD, name: user.name },
  });
}

async function main(): Promise<void> {
  const organizationId = await resolveOrganizationId();
  for (const user of E2E_USERS) {
    await ensureUser(organizationId, user);
  }
  await ensureE2eSiteKey(organizationId, "MAIN", process.env.SITE_API_KEY);
  await ensureE2eSiteKey(
    organizationId,
    "CHALLENGE",
    process.env.CHALLENGE_SITE_API_KEY,
  );
  await ensureE2eYoutubeChannel(organizationId);
  await resetE2eSermons(organizationId);
  // Plan 1.14: the challenge quizzes cite the RV1909; load it into the (otherwise empty) test db.
  await ensureBibleVerses();
  console.info(
    `E2E users and web site key ready: ${E2E_USERS.map((user) => user.email).join(", ")}`,
  );
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}

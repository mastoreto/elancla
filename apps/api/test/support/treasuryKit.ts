import type { PermissionGrant } from "@ancla/contracts";
import { db } from "@ancla/db";
import { getAuth } from "../../src/core/auth";
import { resolveOrganizationId } from "../../src/core/tenancy";
import { createApiCaller } from "./apiCaller";
import { createFixtures } from "./fixtures";

/**
 * What the treasury route tests share: the fixtures, a caller, signed-in users by grid, and the
 * rows each test file created so `cleanup()` can remove them (the seeded church is the tenant).
 */
export function createTreasuryKit() {
  const fixtures = createFixtures();
  const call = createApiCaller(fixtures);
  const auth = getAuth();
  const accountIds: string[] = [];
  const bankIds: string[] = [];
  const fundIds: string[] = [];
  const categoryIds: string[] = [];
  const run = crypto.randomUUID().slice(0, 8);

  return {
    fixtures,
    call,
    /** A suffix no other run uses, so names never collide with seeded or leftover rows. */
    run,
    organizationId: (): Promise<string> => resolveOrganizationId(),

    /** The `Cookie` of a user holding exactly this grid. */
    async cookieFor(
      label: string,
      grants: readonly PermissionGrant[],
    ): Promise<string> {
      return fixtures.signIn(
        auth,
        await fixtures.passwordUser(auth, label, grants),
      );
    },

    /** Cookie of the seeded admin role. */
    async adminCookie(): Promise<string> {
      return fixtures.signIn(
        auth,
        await fixtures.passwordUser(auth, "treasury-admin", ["admin"]),
      );
    },

    trackAccount: (id: string) => accountIds.push(id),
    trackBank: (id: string) => bankIds.push(id),
    trackFund: (id: string) => fundIds.push(id),
    trackCategory: (id: string) => categoryIds.push(id),

    async cleanup(): Promise<void> {
      // Entries keep their account, fund and category (Restrict): they go first. A counter-entry
      // and the entry it cancels are removed in one statement (NO ACTION is checked at its end).
      await db.movement.deleteMany({
        where: {
          OR: [
            { accountId: { in: accountIds } },
            { fundId: { in: fundIds } },
            { categoryId: { in: categoryIds } },
          ],
        },
      });
      await db.treasuryAccount.deleteMany({
        where: { id: { in: accountIds } },
      });
      await db.bank.deleteMany({ where: { id: { in: bankIds } } });
      await db.fund.deleteMany({ where: { id: { in: fundIds } } });
      await db.treasuryCategory.deleteMany({
        where: { id: { in: categoryIds } },
      });
      await fixtures.cleanup();
    },
  };
}

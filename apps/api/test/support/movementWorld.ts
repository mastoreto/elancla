import {
  grant,
  type MovementDetailDto,
  type MovementListDto,
  PERMISSIONS,
  type TreasuryAccountDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import type { createTreasuryKit } from "./treasuryKit";

type Kit = ReturnType<typeof createTreasuryKit>;

export const MOVEMENT_DAY = "2026-03-10";

interface AccountOptions {
  currency?: string;
  openingBalance?: string;
  kind?: "cash" | "safe";
}

/**
 * What the movement tests share: people with each role of the books, an income and an expense
 * category, accounts made through the API (so their opening balance is posted the real way) and
 * a ministry fund. Everything is tracked in the kit so `cleanup()` removes it.
 */
export async function createMovementWorld(kit: Kit) {
  const admin = await kit.adminCookie();
  const treasurer = await kit.cookieFor("mov-treasurer", [
    grant(PERMISSIONS.movements.view),
    grant(PERMISSIONS.movements.create),
    grant(PERMISSIONS.movements.edit),
    grant(PERMISSIONS.movements.void),
    grant(PERMISSIONS.vouchers.create),
    grant(PERMISSIONS.vouchers.view),
  ]);
  const reader = await kit.cookieFor("mov-reader", [
    grant(PERMISSIONS.movements.view),
  ]);
  const notesReader = await kit.cookieFor("mov-notes-reader", [
    grant(PERMISSIONS.movements.view),
    grant(PERMISSIONS.movementConfidentialNotes.view),
  ]);
  // Registers and also sits on the board: the case where the creator must not vote.
  const creatorVoter = await kit.cookieFor("mov-creator-voter", [
    grant(PERMISSIONS.movements.view),
    grant(PERMISSIONS.movements.create),
    grant(PERMISSIONS.movements.approve),
  ]);
  const board = await Promise.all(
    [1, 2, 3, 4].map((index) =>
      kit.cookieFor(`mov-board-${index}`, [
        grant(PERMISSIONS.movements.view),
        grant(PERMISSIONS.movements.approve),
      ]),
    ),
  );

  const [incomeCategory, expenseCategory] = await Promise.all(
    (["INCOME", "EXPENSE"] as const).map(async (type) => {
      const category = await db.treasuryCategory.create({
        data: {
          organizationId: await kit.organizationId(),
          type,
          name: `${type} ${kit.run}`,
        },
      });
      kit.trackCategory(category.id);
      return category;
    }),
  );

  const ministryId = await kit.fixtures.createMinistry("Movements");
  const ministry = await db.ministry.findUniqueOrThrow({
    where: { id: ministryId },
  });
  const ministryFund = await db.fund.create({
    data: {
      organizationId: await kit.organizationId(),
      kind: "MINISTRY",
      name: ministry.name,
      ministryId,
    },
  });
  kit.trackFund(ministryFund.id);
  const generalFund = await db.fund.findFirstOrThrow({
    where: { organizationId: await kit.organizationId(), kind: "GENERAL" },
  });

  let accountCount = 0;
  async function newAccount(
    options: AccountOptions = {},
  ): Promise<TreasuryAccountDto> {
    accountCount += 1;
    const res = await kit.call("POST", "/treasury/accounts", {
      cookie: admin,
      body: {
        kind: options.kind ?? "cash",
        name: `Mov account ${accountCount} ${kit.run}`,
        currency: options.currency ?? "UYU",
        openingBalance: options.openingBalance ?? "0",
      },
    });
    if (res.status !== 201) {
      throw new Error(`Account was not created: ${await res.text()}`);
    }
    const account = (await res.json()) as TreasuryAccountDto;
    kit.trackAccount(account.id);
    return account;
  }

  const incomeBody = (
    accountId: string,
    overrides: Record<string, unknown> = {},
  ) => ({
    kind: "income",
    accountId,
    categoryId: incomeCategory.id,
    operationDate: MOVEMENT_DAY,
    amount: "100",
    concept: "Ofrenda del domingo",
    ...overrides,
  });

  const expenseBody = (
    accountId: string,
    overrides: Record<string, unknown> = {},
  ) => ({
    kind: "expense",
    accountId,
    categoryId: expenseCategory.id,
    operationDate: MOVEMENT_DAY,
    amount: "40",
    concept: "Compra de insumos",
    counterpartyName: "Ferretería Central",
    ...overrides,
  });

  async function register(
    body: Record<string, unknown>,
    cookie = treasurer,
    headers: Record<string, string> = {},
  ): Promise<Response> {
    return kit.call("POST", "/treasury/movements", { cookie, body, headers });
  }

  /** Registers and returns the entry; fails the test setup loudly when it is refused. */
  async function registered(
    body: Record<string, unknown>,
    cookie = treasurer,
  ): Promise<MovementDetailDto> {
    const res = await register(body, cookie);
    if (res.status !== 201) {
      throw new Error(`Movement was not registered: ${await res.text()}`);
    }
    return (await res.json()) as MovementDetailDto;
  }

  async function detail(
    id: string,
    cookie = treasurer,
  ): Promise<MovementDetailDto> {
    const res = await kit.call("GET", `/treasury/movements/${id}`, { cookie });
    return (await res.json()) as MovementDetailDto;
  }

  async function list(
    query: string,
    cookie = treasurer,
  ): Promise<MovementListDto> {
    const res = await kit.call("GET", `/treasury/movements?${query}`, {
      cookie,
    });
    if (res.status !== 200) {
      throw new Error(`List failed: ${await res.text()}`);
    }
    return (await res.json()) as MovementListDto;
  }

  async function vote(
    id: string,
    cookie: string,
    decision: "approve" | "reject" = "approve",
    comment?: string,
  ): Promise<Response> {
    return kit.call("POST", `/treasury/movements/${id}/approvals`, {
      cookie,
      body: { decision, ...(comment ? { comment } : {}) },
    });
  }

  /** The balance of one account in its currency on a day (today when omitted). */
  async function balanceOf(accountId: string, at?: string): Promise<string> {
    const res = await kit.call(
      "GET",
      `/treasury/balances?groupBy=account${at ? `&at=${at}` : ""}`,
      { cookie: treasurer },
    );
    const body = (await res.json()) as {
      items: { id: string; balance: string }[];
    };
    return (
      body.items.find((item) => item.id === accountId)?.balance ?? "missing"
    );
  }

  return {
    admin,
    treasurer,
    reader,
    notesReader,
    creatorVoter,
    board,
    incomeCategory,
    expenseCategory,
    ministryFund,
    generalFund,
    newAccount,
    incomeBody,
    expenseBody,
    register,
    registered,
    detail,
    list,
    balanceOf,
    vote,
  };
}

export type MovementWorld = Awaited<ReturnType<typeof createMovementWorld>>;

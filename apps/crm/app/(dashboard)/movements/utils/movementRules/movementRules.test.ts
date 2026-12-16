import { describe, expect, test } from "bun:test";
import {
  acceptsAttachments,
  canVoteOnMovement,
  hasCashVoucher,
  isLedgerEntry,
  isMovementEditable,
  isMovementVoidable,
} from "./movementRules";

const standing = {
  status: "posted",
  voided: false,
  voidsMovementId: null,
  kind: "expense",
} as const;

describe("editing and voiding", () => {
  test("a standing entry can be edited and voided", () => {
    expect(isMovementEditable(standing)).toBe(true);
    expect(isMovementVoidable(standing)).toBe(true);
  });

  test("a pending expense can be edited and voided too", () => {
    expect(isMovementEditable({ ...standing, status: "pending_approval" })).toBe(true);
  });

  test("a cancelled, rejected or generated entry cannot", () => {
    expect(isMovementEditable({ ...standing, voided: true })).toBe(false);
    expect(isMovementEditable({ ...standing, status: "rejected" })).toBe(false);
    expect(isMovementEditable({ ...standing, status: "voided" })).toBe(false);
    expect(isMovementVoidable({ ...standing, voidsMovementId: "x" })).toBe(false);
    expect(isMovementVoidable({ ...standing, kind: "opening_balance" })).toBe(false);
  });

  test("files go to any entry that still stands, even a generated one", () => {
    expect(acceptsAttachments({ ...standing, voidsMovementId: "x" })).toBe(true);
    expect(acceptsAttachments({ ...standing, voided: true })).toBe(false);
  });

  test("only incomes and expenses are ledger entries", () => {
    expect(isLedgerEntry({ kind: "income" })).toBe(true);
    expect(isLedgerEntry({ kind: "account_transfer" })).toBe(false);
  });
});

describe("hasCashVoucher", () => {
  test("a recorded income or expense has a voucher", () => {
    expect(hasCashVoucher(standing)).toBe(true);
    expect(hasCashVoucher({ ...standing, kind: "income" })).toBe(true);
  });

  test("a transfer, an opening balance, a counter-entry or a cancelled entry has none", () => {
    expect(hasCashVoucher({ ...standing, kind: "account_transfer" })).toBe(false);
    expect(hasCashVoucher({ ...standing, kind: "opening_balance" })).toBe(false);
    expect(hasCashVoucher({ ...standing, voidsMovementId: "x" })).toBe(false);
    expect(hasCashVoucher({ ...standing, voided: true })).toBe(false);
  });

  test("an expense that waits for the board or was rejected has none", () => {
    expect(hasCashVoucher({ ...standing, status: "pending_approval" })).toBe(false);
    expect(hasCashVoucher({ ...standing, status: "rejected" })).toBe(false);
  });
});

describe("canVoteOnMovement", () => {
  const pending = {
    status: "pending_approval",
    createdById: "creator",
    approvals: [{ userId: "voter" }],
  } as never;

  test("a board member who did not register it and has not voted may vote", () => {
    expect(canVoteOnMovement({ movement: pending, userId: "member", mayApprove: true })).toBe(true);
  });

  test("the creator, a repeat voter and a role without the permission may not", () => {
    expect(canVoteOnMovement({ movement: pending, userId: "creator", mayApprove: true })).toBe(
      false,
    );
    expect(canVoteOnMovement({ movement: pending, userId: "voter", mayApprove: true })).toBe(false);
    expect(canVoteOnMovement({ movement: pending, userId: "member", mayApprove: false })).toBe(
      false,
    );
  });

  test("only a pending expense takes votes", () => {
    const posted = { ...(pending as object), status: "posted" } as never;
    expect(canVoteOnMovement({ movement: posted, userId: "member", mayApprove: true })).toBe(false);
  });
});

import { describe, expect, test } from "bun:test";
import { describeMovementStatus, movementCounts } from "./describeMovementStatus";

const standing = {
  status: "posted",
  voided: false,
  voidsMovementId: null,
  scheduled: false,
  kind: "income",
} as const;

describe("describeMovementStatus", () => {
  test("a posted entry is registered", () => {
    expect(describeMovementStatus(standing)).toEqual({ label: "Registrado", tone: "green" });
  });

  test("a cancelled entry is voided, even though its status stays posted", () => {
    expect(describeMovementStatus({ ...standing, voided: true }).label).toBe("Anulado");
    expect(describeMovementStatus({ ...standing, status: "voided" }).label).toBe("Anulado");
  });

  test("a counter-entry says so", () => {
    expect(describeMovementStatus({ ...standing, voidsMovementId: "x" }).label).toBe(
      "Contra-asiento",
    );
  });

  test("a pending expense awaits votes and a rejected one is rejected", () => {
    expect(describeMovementStatus({ ...standing, status: "pending_approval" }).label).toBe(
      "Por aprobar",
    );
    expect(describeMovementStatus({ ...standing, status: "rejected" }).label).toBe("Rechazado");
  });

  test("a future date is scheduled", () => {
    expect(describeMovementStatus({ ...standing, scheduled: true }).label).toBe("Programado");
  });
});

describe("movementCounts", () => {
  test("only a posted entry whose date came counts", () => {
    expect(movementCounts({ status: "posted", scheduled: false })).toBe(true);
    expect(movementCounts({ status: "posted", scheduled: true })).toBe(false);
    expect(movementCounts({ status: "pending_approval", scheduled: false })).toBe(false);
    expect(movementCounts({ status: "rejected", scheduled: false })).toBe(false);
  });
});

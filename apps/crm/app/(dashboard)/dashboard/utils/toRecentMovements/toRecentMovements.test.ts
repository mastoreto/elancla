import { describe, expect, test } from "bun:test";
import type { MovementDto } from "@ancla/contracts";
import { toRecentMovements } from "./toRecentMovements";

const movement = (overrides: Partial<MovementDto>): MovementDto =>
  ({
    id: "m",
    kind: "income",
    direction: "in",
    concept: "Ofrenda dominical",
    counterpartyName: null,
    categoryName: "Ofrendas",
    accountName: "Caja",
    currency: "UYU",
    amount: "45000.0000",
    voided: false,
    voidsMovementId: null,
    ...overrides,
  }) as MovementDto;

describe("toRecentMovements", () => {
  test("writes an income with a plus and an expense with a minus", () => {
    const [income, expense] = toRecentMovements([
      movement({ id: "a" }),
      movement({
        id: "b",
        kind: "expense",
        direction: "out",
        counterpartyName: "UTE",
        amount: "8500",
      }),
    ]);
    expect(income).toMatchObject({ kind: "income", amount: "+ UYU 45.000,00", note: "Ofrendas" });
    expect(expense).toMatchObject({ kind: "expense", amount: "− UYU 8.500,00", note: "UTE" });
  });

  test("skips transfers, counter-entries and cancelled entries", () => {
    const result = toRecentMovements([
      movement({ id: "t", kind: "account_transfer" }),
      movement({ id: "c", voidsMovementId: "x" }),
      movement({ id: "v", voided: true }),
      movement({ id: "ok" }),
    ]);
    expect(result.map((item) => item.id)).toEqual(["ok"]);
  });

  test("keeps the first six", () => {
    const many = Array.from({ length: 9 }, (_, index) => movement({ id: String(index) }));
    expect(toRecentMovements(many)).toHaveLength(6);
  });
});

import { describe, expect, test } from "bun:test";
import type { MovementDto } from "@ancla/contracts";
import { getChurchRoutePath } from "@/lib/church";
import { toPendingApprovals } from "./toPendingApprovals";

const expense = (id: string, createdByName: string | null): MovementDto =>
  ({
    id,
    concept: "Suministros para campamento",
    fundName: "Jóvenes",
    createdByName,
    amount: "15000.0000",
    currency: "UYU",
  }) as MovementDto;

describe("toPendingApprovals", () => {
  test("names the concept, who registered it and the amount, and links to the entry", () => {
    const [first] = toPendingApprovals([expense("m1", "Carlos Rodríguez")]);
    expect(first).toMatchObject({
      id: "m1",
      initials: "CR",
      title: "Suministros para campamento",
      owner: "Jóvenes · Carlos Rodríguez",
      amount: "UYU 15.000,00",
      href: `${getChurchRoutePath("movements")}?detail=m1`,
    });
  });

  test("rotates the tones and survives an unknown author", () => {
    const result = toPendingApprovals([
      expense("a", null),
      expense("b", "Ana"),
      expense("c", "Roberto Silva"),
      expense("d", "Diego"),
    ]);
    expect(result.map((item) => item.tone)).toEqual(["rose", "gold", "green", "rose"]);
    expect(result[0]?.initials).toBe("?");
    expect(result[0]?.owner).toBe("Jóvenes");
  });
});

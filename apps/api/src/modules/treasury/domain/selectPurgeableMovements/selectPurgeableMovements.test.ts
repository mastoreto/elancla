import { describe, expect, test } from "bun:test";
import {
  type PurgeNode,
  selectPurgeableMovements,
} from "./selectPurgeableMovements";

const node = (
  id: string,
  links: Partial<Omit<PurgeNode, "id">> = {},
): PurgeNode => ({
  id,
  voidsMovementId: null,
  transferGroupId: null,
  ...links,
});

describe("selectPurgeableMovements", () => {
  test("a lone entry goes", () => {
    expect([...selectPurgeableMovements([node("a")], [])]).toEqual(["a"]);
  });

  test("a counter-entry and the entry it cancels go together", () => {
    const original = node("a");
    const counter = node("b", { voidsMovementId: "a" });
    expect(
      [
        ...selectPurgeableMovements([original, counter], [original, counter]),
      ].sort(),
    ).toEqual(["a", "b"]);
  });

  test("an old entry whose counter-entry is newer stays", () => {
    const original = node("a");
    const newerCounter = node("b", { voidsMovementId: "a" });
    expect(selectPurgeableMovements([original], [newerCounter]).size).toBe(0);
  });

  test("a transfer goes only when both legs are old", () => {
    const out = node("a", { transferGroupId: "g" });
    const incoming = node("b", { transferGroupId: "g" });
    expect(selectPurgeableMovements([out], [out, incoming]).size).toBe(0);
    expect(
      [...selectPurgeableMovements([out, incoming], [out, incoming])].sort(),
    ).toEqual(["a", "b"]);
  });

  test("a chain is kept as a whole when one link stays", () => {
    const transferOut = node("a", { transferGroupId: "g" });
    const transferIn = node("b", { transferGroupId: "g" });
    const counterOfIn = node("c", { voidsMovementId: "b" });
    expect(
      selectPurgeableMovements(
        [transferOut, transferIn],
        [transferOut, transferIn, counterOfIn],
      ).size,
    ).toBe(0);
  });
});

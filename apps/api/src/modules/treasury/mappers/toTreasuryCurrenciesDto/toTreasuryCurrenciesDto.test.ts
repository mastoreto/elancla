import { describe, expect, test } from "bun:test";
import { toTreasuryCurrenciesDto } from "./toTreasuryCurrenciesDto";

describe("toTreasuryCurrenciesDto", () => {
  test("lists the enabled currencies in catalog order", () => {
    const dto = toTreasuryCurrenciesDto({ currencies: ["USD", "UYU"] });
    expect(dto.enabled).toEqual(["UYU", "USD"]);
    expect(dto.available).toContain("EUR");
  });

  test("keeps a currency outside the catalog after the known ones", () => {
    expect(
      toTreasuryCurrenciesDto({ currencies: ["CLP", "USD"] }).enabled,
    ).toEqual(["USD", "CLP"]);
  });
});

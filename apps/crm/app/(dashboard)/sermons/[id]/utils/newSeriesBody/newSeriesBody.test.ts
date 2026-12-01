import { describe, expect, test } from "bun:test";
import { upsertSermonSeriesBody } from "@ancla/contracts";
import { buildNewSeriesBody } from "./newSeriesBody";

describe("buildNewSeriesBody", () => {
  test("builds the title and slug in the default language, and the contract accepts it", () => {
    const body = buildNewSeriesBody("  Un Camino Nuevo ", "es");
    expect(body).toEqual({
      translations: {
        es: { title: "Un Camino Nuevo", slug: "un-camino-nuevo", description: null, tags: [] },
      },
    });
    expect(upsertSermonSeriesBody.safeParse(body).success).toBe(true);
  });

  test("a title that cannot be a slug or does not fit gives nothing", () => {
    expect(buildNewSeriesBody("   ", "es")).toBeNull();
    expect(buildNewSeriesBody("¿?!", "es")).toBeNull();
    expect(buildNewSeriesBody("x".repeat(81), "es")).toBeNull();
  });
});

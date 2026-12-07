import { describe, expect, test } from "bun:test";
import type { ChallengeEditionDto } from "@ancla/contracts";
import { editionTitle } from "./editionTitle";

const edition = (translations: ChallengeEditionDto["translations"]) =>
  ({ year: 2026, translations }) as ChallengeEditionDto;

describe("editionTitle", () => {
  test("joins the year and the default-language title", () => {
    expect(
      editionTitle(
        edition({
          es: { title: "Efesios", subtitle: null, description: null, seoDescription: null },
        }),
        "es",
      ),
    ).toBe("2026 · Efesios");
  });

  test("falls back to the year", () => {
    expect(editionTitle(edition({}), "es")).toBe("2026");
  });
});

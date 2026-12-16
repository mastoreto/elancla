import { describe, expect, test } from "bun:test";
import { openVerdictLabel } from "./openVerdictLabel";

describe("openVerdictLabel", () => {
  test("names each verdict with its points", () => {
    expect(openVerdictLabel("ALIGNED")).toBe("En la línea (20 pts)");
    expect(openVerdictLabel("PARTIAL")).toBe("Parcial (10 pts)");
    expect(openVerdictLabel("OFF")).toBe("No va en la línea (0 pts)");
  });

  test("an ungraded answer says it waits", () => {
    expect(openVerdictLabel(null)).toBe("Sin corregir");
  });
});

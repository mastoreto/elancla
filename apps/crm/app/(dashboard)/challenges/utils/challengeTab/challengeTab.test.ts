import { describe, expect, test } from "bun:test";
import { challengeTabQuery, parseChallengeTab } from "./challengeTab";

describe("parseChallengeTab", () => {
  test("keeps a known tab and falls back to the readings", () => {
    expect(parseChallengeTab("participantes")).toBe("participantes");
    expect(parseChallengeTab(undefined)).toBe("lecturas");
    expect(parseChallengeTab("otra")).toBe("lecturas");
  });
});

describe("challengeTabQuery", () => {
  test("leaves the default tab out of the address", () => {
    expect(challengeTabQuery("e1", "lecturas")).toBe("?edition=e1");
    expect(challengeTabQuery("e1", "estadisticas")).toBe("?edition=e1&tab=estadisticas");
  });
});

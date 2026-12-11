import { describe, expect, test } from "bun:test";
import { rankingParticipantLabel } from "./rankingParticipantLabel";

describe("rankingParticipantLabel", () => {
  test("prefers the name", () => {
    expect(rankingParticipantLabel({ displayName: "Ana", email: "ana@x.org" })).toBe("Ana");
  });

  test("falls back to the email when there is no name", () => {
    expect(rankingParticipantLabel({ displayName: null, email: "ana@x.org" })).toBe("ana@x.org");
    expect(rankingParticipantLabel({ displayName: "  ", email: "ana@x.org" })).toBe("ana@x.org");
  });

  test("never renders empty", () => {
    expect(rankingParticipantLabel({ displayName: null, email: null })).toBe("—");
  });
});

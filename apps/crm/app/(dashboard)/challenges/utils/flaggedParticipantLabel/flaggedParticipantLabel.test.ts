import { describe, expect, test } from "bun:test";
import { flaggedParticipantLabel } from "./flaggedParticipantLabel";

describe("flaggedParticipantLabel", () => {
  test("prefers the name, then the email, then says anonymous", () => {
    expect(flaggedParticipantLabel({ displayName: " Ana ", email: "a@x.uy" })).toBe("Ana");
    expect(flaggedParticipantLabel({ displayName: null, email: "a@x.uy" })).toBe("a@x.uy");
    expect(flaggedParticipantLabel({ displayName: "  ", email: null })).toBe("Anónimo");
  });
});

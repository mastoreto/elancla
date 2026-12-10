import { describe, expect, test } from "bun:test";
import { emailCodeMatches, issueEmailCode } from "./emailCode";

const NOW = new Date("2027-01-05T10:00:00Z");

describe("emailCode", () => {
  test("six digits that expire in ten minutes", () => {
    const issued = issueEmailCode("ana@example.org", NOW);
    expect(issued.code).toMatch(/^\d{6}$/);
    expect(issued.expiresAt.toISOString()).toBe("2027-01-05T10:10:00.000Z");
  });

  test("matches only its own email and code", () => {
    const issued = issueEmailCode("ana@example.org", NOW);
    expect(emailCodeMatches("ana@example.org", issued.code, issued.hash)).toBe(
      true,
    );
    expect(emailCodeMatches("eva@example.org", issued.code, issued.hash)).toBe(
      false,
    );
    const other = issued.code === "000000" ? "000001" : "000000";
    expect(emailCodeMatches("ana@example.org", other, issued.hash)).toBe(false);
  });
});

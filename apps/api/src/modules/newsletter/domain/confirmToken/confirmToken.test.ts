import { describe, expect, test } from "bun:test";
import {
  CONFIRM_TOKEN_TTL_DAYS,
  hashConfirmToken,
  issueConfirmToken,
} from "./confirmToken";

describe("issueConfirmToken", () => {
  const now = new Date("2026-12-01T10:00:00Z");

  test("is a 43 character base64url string whose hash is what is stored", () => {
    const issued = issueConfirmToken(now);
    expect(issued.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(issued.hash).toBe(hashConfirmToken(issued.token));
    expect(issued.hash).not.toContain(issued.token);
  });

  test("expires seven days later", () => {
    const { expiresAt } = issueConfirmToken(now);
    expect(expiresAt.getTime() - now.getTime()).toBe(
      CONFIRM_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    );
    expect(CONFIRM_TOKEN_TTL_DAYS).toBe(7);
  });

  test("two tokens are never the same", () => {
    expect(issueConfirmToken(now).token).not.toBe(issueConfirmToken(now).token);
  });
});

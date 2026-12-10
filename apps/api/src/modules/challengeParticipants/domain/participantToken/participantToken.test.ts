import { describe, expect, test } from "bun:test";
import {
  hashParticipantToken,
  issueParticipantToken,
} from "./participantToken";

describe("participantToken", () => {
  test("stores only the hash of a long random token", () => {
    const { token, hash } = issueParticipantToken();
    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(hash).toBe(hashParticipantToken(token));
    expect(hash).not.toContain(token);
  });

  test("two tokens never repeat", () => {
    expect(issueParticipantToken().token).not.toBe(
      issueParticipantToken().token,
    );
  });
});

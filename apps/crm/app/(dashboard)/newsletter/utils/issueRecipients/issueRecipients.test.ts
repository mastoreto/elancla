import { describe, expect, test } from "bun:test";
import { issueRecipientsLabel } from "./issueRecipients";

describe("issueRecipientsLabel", () => {
  test("a draft shows a dash", () => {
    expect(
      issueRecipientsLabel({ status: "DRAFT", recipients: { delivered: 0, pending: 9 } }),
    ).toBe("—");
  });

  test("a send in progress shows delivered out of the total", () => {
    const issue = { status: "SENDING", recipients: { delivered: 3, pending: 2 } } as const;
    expect(issueRecipientsLabel(issue)).toBe("3 / 5");
  });

  test("a sent issue shows everyone delivered", () => {
    const issue = { status: "SENT", recipients: { delivered: 12, pending: 0 } } as const;
    expect(issueRecipientsLabel(issue)).toBe("12 / 12");
  });
});

import { describe, expect, test } from "bun:test";
import { describeIssueRecipients } from "./issueRecipients";

describe("describeIssueRecipients", () => {
  test("a draft counts who would get it", () => {
    expect(describeIssueRecipients("DRAFT", { delivered: 0, pending: 3 })).toBe(
      "Lo recibirán 3 suscriptores confirmados.",
    );
  });

  test("a sent issue counts who got it", () => {
    expect(describeIssueRecipients("SENT", { delivered: 1, pending: 0 })).toBe(
      "Entregado a 1 suscriptor.",
    );
  });

  test("a sending issue says what is missing", () => {
    expect(describeIssueRecipients("SENDING", { delivered: 8, pending: 2 })).toBe(
      "Entregado a 8 suscriptores; faltan 2.",
    );
  });
});

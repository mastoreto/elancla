import { describe, expect, test } from "bun:test";
import type { NewsletterIssueDto } from "@ancla/contracts";
import type { IssuePermissions } from "../../types";
import { resolveIssueActions } from "./resolveIssueActions";

const ALL: IssuePermissions = { create: true, edit: true, publish: true, delete: true };
const NONE: IssuePermissions = { create: false, edit: false, publish: false, delete: false };

function issueWith(status: NewsletterIssueDto["status"]): NewsletterIssueDto {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    version: 1,
    status,
    postIds: [],
    translations: {},
    recipients: { delivered: 0, pending: 4 },
    createdAt: "2026-12-01T10:00:00.000Z",
    sentAt: null,
  };
}

describe("resolveIssueActions", () => {
  test("a new issue can only be saved: the rest waits for the first save", () => {
    const plan = resolveIssueActions({ issue: null, dirty: false, permissions: ALL });
    expect(plan.editable).toBe(true);
    expect(plan.save).toBe("enabled");
    expect([plan.preview, plan.test, plan.send]).toEqual(["hidden", "hidden", "hidden"]);
    expect(plan.remove).toBe("hidden");
    expect(plan.hint).not.toBeNull();
  });

  test("a clean saved draft can be reviewed, tested and sent", () => {
    const plan = resolveIssueActions({ issue: issueWith("DRAFT"), dirty: false, permissions: ALL });
    expect([plan.preview, plan.test, plan.send, plan.remove]).toEqual([
      "enabled",
      "enabled",
      "enabled",
      "enabled",
    ]);
    expect(plan.save).toBe("disabled");
    expect(plan.hint).toBeNull();
  });

  test("unsaved changes disable review and send and ask to save", () => {
    const plan = resolveIssueActions({ issue: issueWith("DRAFT"), dirty: true, permissions: ALL });
    expect([plan.preview, plan.test, plan.send]).toEqual(["disabled", "disabled", "disabled"]);
    expect(plan.save).toBe("enabled");
    expect(plan.hint).not.toBeNull();
  });

  test("a sending issue is read-only and can be resumed", () => {
    const plan = resolveIssueActions({
      issue: issueWith("SENDING"),
      dirty: false,
      permissions: ALL,
    });
    expect(plan.editable).toBe(false);
    expect(plan.resume).toBe("enabled");
    expect([plan.save, plan.test, plan.send, plan.remove]).toEqual([
      "hidden",
      "hidden",
      "hidden",
      "hidden",
    ]);
    expect(plan.notice).toContain("en curso");
  });

  test("a sent issue is history", () => {
    const plan = resolveIssueActions({ issue: issueWith("SENT"), dirty: false, permissions: ALL });
    expect(plan.editable).toBe(false);
    expect(plan.resume).toBe("hidden");
    expect(plan.notice).toContain("ya se mandó");
  });

  test("a viewer sees no controls and a read-only notice", () => {
    const plan = resolveIssueActions({
      issue: issueWith("DRAFT"),
      dirty: false,
      permissions: NONE,
    });
    expect(plan.editable).toBe(false);
    expect([plan.save, plan.preview, plan.test, plan.send, plan.remove]).toEqual([
      "hidden",
      "hidden",
      "hidden",
      "hidden",
      "hidden",
    ]);
    expect(plan.notice).toContain("modo lectura");
    expect(plan.hint).toBeNull();
  });

  test("editing without the publish permission hides send only", () => {
    const plan = resolveIssueActions({
      issue: issueWith("DRAFT"),
      dirty: false,
      permissions: { ...ALL, publish: false },
    });
    expect(plan.send).toBe("hidden");
    expect(plan.test).toBe("enabled");
  });
});

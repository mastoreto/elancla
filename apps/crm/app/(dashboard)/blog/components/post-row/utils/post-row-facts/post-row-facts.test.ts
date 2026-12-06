import { describe, expect, test } from "bun:test";
import type { PostListItemDto, RevisionSummaryDto } from "@ancla/contracts";
import { postRowFacts } from "./post-row-facts";

const PERSON = { id: "00000000-0000-4000-8000-000000000001", name: "Ana" };

function revision(
  number: number,
  state: RevisionSummaryDto["state"],
  publishedAt: string | null = null,
): RevisionSummaryDto {
  return {
    id: `00000000-0000-4000-8000-00000000000${number}`,
    number,
    state,
    author: PERSON,
    reviewer: null,
    comment: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    submittedAt: null,
    decidedAt: null,
    publishedAt,
  };
}

function post(
  live: RevisionSummaryDto | null,
  working: RevisionSummaryDto | null,
): PostListItemDto {
  return {
    id: "00000000-0000-4000-8000-0000000000aa",
    title: "Esperar bien",
    category: null,
    author: null,
    live,
    working,
    publicUrl: null,
    views30d: 0,
    viewsTotal: 0,
  };
}

describe("post row facts", () => {
  test("a post with no draft yet has no revision and can only be deleted", () => {
    expect(postRowFacts(post(null, null))).toEqual({
      revision: null,
      publishedOn: undefined,
      canPause: false,
      canResume: false,
      canDelete: true,
    });
  });

  test("a published post with a new draft shows the draft's number and can be paused", () => {
    const facts = postRowFacts(
      post(revision(2, "published", "2026-11-20T15:00:00.000Z"), revision(3, "draft")),
    );
    expect(facts.revision).toBe(3);
    expect(facts.publishedOn).toBe("2026-11-20");
    expect(facts.canPause).toBe(true);
    expect(facts.canDelete).toBe(false);
  });

  test("a paused post resumes only when nothing newer is in progress", () => {
    expect(postRowFacts(post(revision(2, "paused"), null)).canResume).toBe(true);
    expect(postRowFacts(post(revision(2, "paused"), revision(3, "in_review"))).canResume).toBe(
      false,
    );
  });
});

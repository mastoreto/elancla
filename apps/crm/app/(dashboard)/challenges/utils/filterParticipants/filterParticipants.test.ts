import { describe, expect, test } from "bun:test";
import type { ChallengeParticipantListItemDto } from "@ancla/contracts";
import { filterParticipants } from "./filterParticipants";

function participant(email: string, displayName: string | null): ChallengeParticipantListItemDto {
  return {
    id: email,
    email,
    displayName,
    registeredAt: "2026-12-01T10:00:00.000Z",
    lastSeenAt: "2026-12-02T10:00:00.000Z",
    daysRead: 0,
    completed: false,
  };
}

const PEOPLE = [participant("ana@ejemplo.uy", "Ana Gómez"), participant("juan@ejemplo.uy", null)];

describe("filterParticipants", () => {
  test("an empty search keeps everyone", () => {
    expect(filterParticipants(PEOPLE, "  ")).toHaveLength(2);
  });

  test("matches the email or the name, ignoring case and accents", () => {
    expect(filterParticipants(PEOPLE, "JUAN").map((p) => p.email)).toEqual(["juan@ejemplo.uy"]);
    expect(filterParticipants(PEOPLE, "gomez").map((p) => p.email)).toEqual(["ana@ejemplo.uy"]);
  });
});

import { describe, expect, test } from "bun:test";
import type { ChallengeEditionDto } from "@ancla/contracts";
import { pickEdition } from "./pickEdition";

const edition = (year: number, isActive = false): ChallengeEditionDto =>
  ({ id: `e${year}`, year, isActive }) as ChallengeEditionDto;

const EDITIONS = [edition(2027), edition(2026, true), edition(2025)];

describe("pickEdition", () => {
  test("takes the asked year first", () => {
    expect(pickEdition(EDITIONS, "2025", 2027)?.year).toBe(2025);
  });

  test("falls back to the active edition", () => {
    expect(pickEdition(EDITIONS, undefined, 2027)?.year).toBe(2026);
    expect(pickEdition(EDITIONS, "1999", 2027)?.year).toBe(2026);
    expect(pickEdition(EDITIONS, "abc", 2027)?.year).toBe(2026);
  });

  test("without an active one, takes the current year, else the latest", () => {
    const inactive = [edition(2027), edition(2025), edition(2024)];
    expect(pickEdition(inactive, undefined, 2025)?.year).toBe(2025);
    expect(pickEdition(inactive, undefined, 2030)?.year).toBe(2027);
  });

  test("is null without editions", () => {
    expect(pickEdition([], undefined, 2026)).toBeNull();
  });
});

import { describe, expect, test } from "bun:test";
import type { ScoredContent } from "../scoreParticipantWeeks";
import {
  type RankableParticipant,
  rankChallengeParticipants,
} from "./rankChallengeParticipants";

const translation = (correctIndex: number) => ({
  title: "t",
  slug: "t",
  quiz: [
    { prompt: "p", options: ["a", "b"], correctIndex },
    { prompt: "q", options: ["a", "b"], correctIndex },
  ],
});
const contents: ScoredContent[] = [
  {
    devotionalId: "a1",
    day: 1,
    kind: "article",
    translations: { es: translation(0) },
  },
  {
    devotionalId: "q8",
    day: 8,
    kind: "quiz",
    translations: { es: translation(1), en: translation(0) },
  },
];
const at = (hour: number) => new Date(Date.UTC(2027, 0, 1, hour));
const person = (
  id: string,
  progress: RankableParticipant["progress"],
  extra: Partial<RankableParticipant> = {},
): RankableParticipant => ({
  id,
  displayName: null,
  email: null,
  showNameInRanking: false,
  locale: "es",
  progress,
  ...extra,
});
const rank = (participants: RankableParticipant[], week?: number) =>
  rankChallengeParticipants({
    contents,
    participants,
    defaultLocale: "es",
    week,
  });

describe("rankChallengeParticipants", () => {
  test("totals readings, quizzes, hits and points; best first", () => {
    const rows = rank([
      person("low", [{ devotionalId: "a1", readAt: at(1), quizAnswers: null }]),
      person("high", [
        { devotionalId: "a1", readAt: at(1), quizAnswers: [0, 0] },
        { devotionalId: "q8", readAt: at(2), quizAnswers: [1, 0] },
      ]),
    ]);
    expect(rows.map((row) => row.participantId)).toEqual(["high", "low"]);
    expect(rows[0]).toMatchObject({
      position: 1,
      readings: 1,
      quizzes: 2,
      correctAnswers: 3,
      points: 10 + 5 + 10 + 5 + 5,
    });
    expect(rows[1]).toMatchObject({ position: 2, points: 10 });
  });

  test("a week counts only the contents of its days, even when read late", () => {
    const people = [
      person("p", [
        { devotionalId: "a1", readAt: at(20), quizAnswers: null },
        { devotionalId: "q8", readAt: at(21), quizAnswers: [1, 1] },
      ]),
    ];
    expect(rank(people, 1)[0]?.points).toBe(10);
    expect(rank(people, 2)[0]).toMatchObject({ points: 15, readings: 0 });
    expect(rank(people)[0]?.points).toBe(25);
  });

  test("grades in the participant's language", () => {
    const [row] = rank([
      person(
        "en",
        [{ devotionalId: "q8", readAt: at(1), quizAnswers: [0, 0] }],
        {
          locale: "en",
        },
      ),
    ]);
    expect(row?.correctAnswers).toBe(2);
  });

  test("ties share a position (competition ranking) and break by earlier activity, then id", () => {
    const read = (hour: number) => [
      { devotionalId: "a1", readAt: at(hour), quizAnswers: null },
    ];
    const rows = rank([
      person("c", read(5)),
      person("b", read(5)),
      person("a", read(9)),
      person("z", [{ devotionalId: "a1", readAt: at(1), quizAnswers: [0, 0] }]),
      person("none", []),
    ]);
    expect(rows.map((row) => [row.participantId, row.position])).toEqual([
      ["z", 1],
      ["b", 2],
      ["c", 2],
      ["a", 2],
      ["none", 5],
    ]);
  });

  test("ignores progress of devotionals outside the edition", () => {
    expect(
      rank([
        person("p", [
          { devotionalId: "other", readAt: at(1), quizAnswers: null },
        ]),
      ])[0]?.points,
    ).toBe(0);
  });
});

describe("rankChallengeParticipants with quiz attempts", () => {
  const attempt = (leaves: number) => ({
    devotionalId: "q8",
    level: 1,
    correctCount: 2,
    answeredCount: 2,
    leaves,
    submitted: true,
  });
  const row = [{ devotionalId: "q8", readAt: at(2), quizAnswers: null }];

  test("scores half points and orders by them", () => {
    const rows = rank([
      person("clean", row, { attempts: [attempt(0)] }),
      person("left", row, { attempts: [attempt(1)] }),
    ]);
    expect(rows.map((item) => [item.participantId, item.points])).toEqual([
      ["clean", 15],
      ["left", 7.5],
    ]);
  });

  test("a participant at the floor still ranks, with zero", () => {
    const [only] = rank([person("floor", row, { attempts: [attempt(4)] })]);
    expect(only).toMatchObject({ points: 0, quizzes: 1, correctAnswers: 2 });
  });

  test("reports each person's leaves and what they took off, even at the floor", () => {
    const rows = rank([
      person("clean", row, { attempts: [attempt(0)] }),
      person("left", row, { attempts: [attempt(1)] }),
      person("floor", row, { attempts: [attempt(4)] }),
    ]);
    const byId = new Map(rows.map((item) => [item.participantId, item]));
    expect(byId.get("clean")).toMatchObject({ leaves: 0, penaltyPoints: 0 });
    expect(byId.get("left")).toMatchObject({ leaves: 1, penaltyPoints: 7.5 });
    expect(byId.get("floor")).toMatchObject({ leaves: 4, penaltyPoints: 30 });
  });

  test("an open attempt counts no leaves, and a week filter counts only its leaves", () => {
    const open = { ...attempt(2), submitted: false };
    const [openRow] = rank([person("open", row, { attempts: [open] })]);
    expect(openRow).toMatchObject({ leaves: 0, penaltyPoints: 0 });
    const [otherWeek] = rank(
      [person("left", row, { attempts: [attempt(1)] })],
      1,
    );
    expect(otherWeek).toMatchObject({ leaves: 0, penaltyPoints: 0 });
  });

  test("halved days count half in the points and are counted for the CRM", () => {
    const rows = rank([
      person("on-time", [
        { devotionalId: "a1", readAt: at(1), quizAnswers: null },
      ]),
      person("halved", [
        {
          devotionalId: "a1",
          readAt: at(1),
          quizAnswers: null,
          recovery: "halved",
        },
      ]),
      person("grace", [
        {
          devotionalId: "a1",
          readAt: at(1),
          quizAnswers: null,
          recovery: "grace",
        },
      ]),
    ]);
    const byId = new Map(rows.map((item) => [item.participantId, item]));
    expect(byId.get("on-time")).toMatchObject({ points: 10, halvedDays: 0 });
    expect(byId.get("grace")).toMatchObject({ points: 10, halvedDays: 0 });
    expect(byId.get("halved")).toMatchObject({ points: 5, halvedDays: 1 });
    expect(rows.at(-1)?.participantId).toBe("halved");
  });
});

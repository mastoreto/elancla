import { describe, expect, test } from "bun:test";
import type { StoredQuizQuestion } from "../gradeQuizAttempt";
import { placeOpenQuestion } from "./placeOpenQuestion";

const choice = (prompt: string): StoredQuizQuestion => ({
  prompt,
  options: ["a", "b", "c"],
  correctIndex: 0,
});
const open: StoredQuizQuestion = {
  kind: "open",
  id: "open-1",
  prompt: "¿Por qué?",
  options: [],
  correctIndex: -1,
  reference: "Porque sí",
};

describe("placeOpenQuestion", () => {
  test("replaces the last question of a full quiz", () => {
    const quiz = ["1", "2", "3", "4", "5"].map(choice);
    const placed = placeOpenQuestion(quiz, open, 5);
    expect(placed).toHaveLength(5);
    expect(placed.slice(0, 4)).toEqual(quiz.slice(0, 4));
    expect(placed[4]).toBe(open);
  });

  test("a quiz with room left just gets it at the end", () => {
    const quiz = ["1", "2"].map(choice);
    expect(placeOpenQuestion(quiz, open, 5)).toEqual([...quiz, open]);
  });
});

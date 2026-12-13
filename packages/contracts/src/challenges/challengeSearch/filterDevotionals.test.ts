import { expect, test } from "bun:test";
import { filterDevotionals } from "./filterDevotionals";

const days = [
  { day: 1, kind: "article" as const, title: "Descansar en Él" },
  { day: 2, kind: "quiz" as const, title: "Para pensar" },
  { day: 3, kind: "article" as const, title: "La fe" },
];
const base = {
  filter: "all" as const,
  query: "",
  readDays: new Set([1]),
  passageOf: (day: number) => (day === 3 ? "Hebreos 11" : "Mateo 11"),
};

test("filters by status and kind", () => {
  expect(
    filterDevotionals(days, { ...base, filter: "pending" }).map((d) => d.day),
  ).toEqual([2, 3]);
  expect(
    filterDevotionals(days, { ...base, filter: "quiz" }).map((d) => d.day),
  ).toEqual([2]);
});

test("searches titles and passages without accents", () => {
  expect(
    filterDevotionals(days, { ...base, query: "el" }).map((d) => d.day),
  ).toEqual([1]);
  expect(
    filterDevotionals(days, { ...base, query: "hebreos" }).map((d) => d.day),
  ).toEqual([3]);
});

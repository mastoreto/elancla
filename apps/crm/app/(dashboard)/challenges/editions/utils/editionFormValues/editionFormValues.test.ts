import { describe, expect, test } from "bun:test";
import { createChallengeEditionBody } from "@ancla/contracts";
import {
  emptyReading,
  toEditionBody,
  toEditionFormValues,
  validateEditionForm,
} from "./editionFormValues";

describe("edition form values", () => {
  test("a complete form becomes a body the contract accepts", () => {
    const values = toEditionFormValues(null, ["es", "en"]);
    values.year = "2027";
    values.startsOn = "2027-01-11";
    values.endsOn = "2027-01-22";
    values.translations.es = { ...values.translations.es, title: "Romanos" } as never;
    values.readings = [
      {
        ...emptyReading(),
        passage: {
          key: "p",
          book: "Rom",
          chapter: "1",
          verseFrom: "",
          chapterTo: "8",
          verseTo: "",
        },
        startsOn: "2027-01-11",
        endsOn: "2027-01-16",
      },
    ];
    expect(validateEditionForm(values, "es")).toEqual({});
    const body = toEditionBody(values);
    expect(createChallengeEditionBody.safeParse(body).success).toBe(true);
    expect(Object.keys(body.translations)).toEqual(["es"]);
  });

  test("reports the missing title, dates and a reading out of order", () => {
    const values = toEditionFormValues(null, ["es"]);
    values.endsOn = "2027-01-01";
    values.startsOn = "2027-01-10";
    values.readings = [emptyReading()];
    const errors = validateEditionForm(values, "es");
    expect(Object.keys(errors).sort()).toEqual(["endsOn", "readings", "title"]);
  });
});

import { describe, expect, test } from "bun:test";
import { parseQuestionRequestId, questionRequestId } from "./questionRequestId";

const ID = "01a26c8a-ca73-756c-a0b6-6f25fd1268ee";

describe("questionRequestId", () => {
  test("round-trips", () => {
    expect(parseQuestionRequestId(questionRequestId(ID, 2))).toEqual({
      devotionalId: ID,
      level: 2,
    });
  });

  test("rejects ids that are not ours", () => {
    expect(parseQuestionRequestId("request-1")).toBeNull();
    expect(parseQuestionRequestId(`${ID}:L4`)).toBeNull();
    expect(parseQuestionRequestId(`${ID}:L1:L2`)).toBeNull();
  });
});

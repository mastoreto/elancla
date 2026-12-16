import { describe, expect, test } from "bun:test";
import { pickOpenQuestion } from "./pickOpenQuestion";

const question = (id: string, timesServed: number) => ({
  id,
  prompt: id,
  reference: "r",
  timesServed,
});

describe("pickOpenQuestion", () => {
  test("nothing to pick from gives null", () => {
    expect(pickOpenQuestion([])).toBeNull();
  });

  test("the least served question wins", () => {
    expect(
      pickOpenQuestion([question("a", 5), question("b", 1), question("c", 3)])
        ?.id,
    ).toBe("b");
  });

  test("ties are broken with the random source", () => {
    const tied = [question("a", 2), question("b", 2), question("c", 9)];
    expect(pickOpenQuestion(tied, () => 0)?.id).toBe("a");
    expect(pickOpenQuestion(tied, () => 0.99)?.id).toBe("b");
  });
});

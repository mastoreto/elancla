import { describe, expect, test } from "bun:test";
import { richTextToPlainText } from "./richTextToPlainText";

const text = (value: string) => ({ type: "text", text: value });

describe("richTextToPlainText", () => {
  test("puts each block on its own line and joins the marks of a block", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "heading", content: [text("Gracia")] },
        {
          type: "paragraph",
          content: [text("Por "), { type: "text", text: "gracia" }],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [text("Uno")] }],
            },
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [text("Dos")] }],
            },
          ],
        },
      ],
    };
    expect(richTextToPlainText(doc)).toBe("Gracia\nPor gracia\nUno\n\nDos");
  });

  test("an empty document gives an empty string", () => {
    expect(richTextToPlainText({ type: "doc" })).toBe("");
  });
});

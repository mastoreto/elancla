import { describe, expect, test } from "bun:test";
import { portableTextToTiptap } from "./portableTextToTiptap";

const block = (text: string, extra: Record<string, unknown> = {}) => ({
  _type: "block",
  style: "normal",
  children: [{ _type: "span", text, marks: [] }],
  ...extra,
});

describe("portableTextToTiptap", () => {
  test("maps styles, marks and links", () => {
    const { doc, warnings } = portableTextToTiptap(
      [
        block("Título", { style: "h1" }),
        {
          _type: "block",
          style: "normal",
          markDefs: [
            { _key: "l1", _type: "link", href: "https://biblia.example" },
          ],
          children: [
            { _type: "span", text: "Gracia ", marks: ["strong"] },
            { _type: "span", text: "aquí", marks: ["l1", "em"] },
          ],
        },
        block("Cita", { style: "blockquote" }),
      ],
      new Map(),
    );
    expect(warnings).toEqual([]);
    expect(doc.content).toEqual([
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "Título" }],
      },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Gracia ", marks: [{ type: "bold" }] },
          {
            type: "text",
            text: "aquí",
            marks: [
              { type: "link", attrs: { href: "https://biblia.example" } },
              { type: "italic" },
            ],
          },
        ],
      },
      {
        type: "blockquote",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Cita" }] },
        ],
      },
    ] as never);
  });

  test("groups list items and turns images into figures", () => {
    const { doc, warnings } = portableTextToTiptap(
      [
        block("uno", { listItem: "bullet", level: 1 }),
        block("dos", { listItem: "bullet", level: 1 }),
        { _type: "image", url: "https://cdn/x.jpg", alt: "Mar" },
        { _type: "image", url: "https://cdn/missing.jpg" },
        { _type: "code" },
      ],
      new Map([["https://cdn/x.jpg", "0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b"]]),
    );
    expect(doc.content.map((node) => node.type)).toEqual([
      "bulletList",
      "figure",
    ]);
    expect(warnings).toHaveLength(2);
  });

  test("an empty body is one empty paragraph", () => {
    expect(portableTextToTiptap([block("")], new Map()).doc.content).toEqual([
      { type: "paragraph" },
    ] as never);
  });
});

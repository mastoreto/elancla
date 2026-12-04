import { describe, expect, test } from "bun:test";
import type { RichTextBlock } from "@ancla/contracts";
import { render } from "@react-email/render";
import { createElement } from "react";
import { RichTextEmail } from "./rich-text-email";

const text = (value: string, marks?: object[]) => ({
  type: "text" as const,
  text: value,
  ...(marks ? { marks } : {}),
});

async function htmlOf(content: RichTextBlock[]): Promise<string> {
  return render(createElement(RichTextEmail, { content }));
}
async function textOf(content: RichTextBlock[]): Promise<string> {
  return render(createElement(RichTextEmail, { content }), {
    plainText: true,
  });
}

describe("RichTextEmail", () => {
  test("renders paragraphs, marks and links", async () => {
    const html = await htmlOf([
      {
        type: "paragraph",
        content: [
          text("Hola "),
          text("fuerte", [{ type: "bold" }]),
          text(" y "),
          text("suave", [{ type: "italic" }]),
          text(" ver ", undefined),
          text("aquí", [
            { type: "link", attrs: { href: "https://example.org/a" } },
          ]),
        ],
      } as RichTextBlock,
    ]);
    expect(html).toContain("<strong>fuerte</strong>");
    expect(html).toContain("<em>suave</em>");
    expect(html).toContain('href="https://example.org/a"');
  });

  test("renders headings, lists and quotes", async () => {
    const plain = await textOf([
      { type: "heading", attrs: { level: 2 }, content: [text("Título")] },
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
      {
        type: "blockquote",
        content: [{ type: "paragraph", content: [text("Cita")] }],
      },
    ]);
    expect(plain).toContain("TÍTULO");
    expect(plain).toContain("Uno");
    expect(plain).toContain("Dos");
    expect(plain).toContain("Cita");
  });

  test("plain text snapshot of a mixed document", async () => {
    expect(
      await textOf([
        { type: "heading", attrs: { level: 3 }, content: [text("Apartado")] },
        {
          type: "orderedList",
          content: [
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [text("Primero")] }],
            },
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [text("Segundo")] }],
            },
          ],
        },
        { type: "horizontalRule" },
        { type: "paragraph", content: [text("Fin")] },
      ]),
    ).toMatchSnapshot();
  });

  test("an unsafe link target is left as plain text", async () => {
    const html = await htmlOf([
      {
        type: "paragraph",
        content: [
          text("clic", [
            { type: "link", attrs: { href: "javascript:alert(1)" } },
          ]),
        ],
      } as RichTextBlock,
    ]);
    expect(html).toContain("clic");
    expect(html).not.toContain("javascript:");
  });
});

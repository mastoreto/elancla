import type { RichTextDoc } from "@ancla/contracts";

export const EMPTY_RICH_TEXT: RichTextDoc = { type: "doc", content: [{ type: "paragraph" }] };

/** A document with no block, or only empty paragraphs, counts as not written. */
export function isRichTextEmpty(doc: RichTextDoc): boolean {
  return doc.content.every((block) => block.type === "paragraph" && !block.content?.length);
}

/** What the editor shows for a stored document: an empty one still needs a paragraph to type in. */
export function richTextForEditor(doc: RichTextDoc | undefined): RichTextDoc {
  return doc && doc.content.length > 0 ? doc : EMPTY_RICH_TEXT;
}

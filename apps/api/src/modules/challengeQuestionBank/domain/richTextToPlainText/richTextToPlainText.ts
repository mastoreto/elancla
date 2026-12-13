/** The part of a rich text node the conversion reads; any document of the contracts fits. */
export interface RichTextNode {
  type: string;
  text?: string;
  content?: readonly RichTextNode[];
}

/** Nodes that end a line: the text after them starts on a new one. */
const BLOCK_TYPES = new Set([
  "paragraph",
  "heading",
  "listItem",
  "codeBlock",
  "figcaption",
]);
const MANY_BLANK_LINES = /\n{3,}/g;

function render(node: RichTextNode): string {
  if (typeof node.text === "string") return node.text;
  if (node.type === "hardBreak") return "\n";
  const inner = (node.content ?? []).map(render).join("");
  return BLOCK_TYPES.has(node.type) ? `${inner}\n` : inner;
}

/** The plain text of a rich text document, one block per line, for a model to read. */
export function richTextToPlainText(doc: RichTextNode): string {
  return render(doc).replace(MANY_BLANK_LINES, "\n\n").trim();
}

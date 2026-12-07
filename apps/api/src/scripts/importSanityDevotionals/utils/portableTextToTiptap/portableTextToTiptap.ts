import { type BlogRichTextDoc, blogRichTextDocSchema } from "@ancla/contracts";
import type { PortableTextBlock } from "../fetchSanityDevotionals";

type Node = Record<string, unknown>;

export interface ConvertedBody {
  doc: BlogRichTextDoc;
  warnings: string[];
}

const HEADING_LEVEL: Record<string, number> = { h1: 2, h2: 2, h3: 3, h4: 3 };
const LINK_PATTERN = /^(https?:|mailto:)/;
const DECORATOR_MARK: Record<string, string> = { strong: "bold", em: "italic" };

function textNodes(block: PortableTextBlock, warnings: string[]): Node[] {
  const links = new Map(
    (block.markDefs ?? []).map((definition) => [definition._key, definition]),
  );
  return (block.children ?? []).flatMap((child): Node[] => {
    const marks = (child.marks ?? []).flatMap((mark): Node[] => {
      const decorator = DECORATOR_MARK[mark];
      if (decorator) return [{ type: decorator }];
      const link = links.get(mark);
      if (link?.href && LINK_PATTERN.test(link.href)) {
        return [{ type: "link", attrs: { href: link.href } }];
      }
      warnings.push(`Dropped the mark "${mark}"`);
      return [];
    });
    // Newlines inside a span become hard breaks; empty pieces are not valid text nodes.
    return (child.text ?? "")
      .split("\n")
      .flatMap((piece, index): Node[] => [
        ...(index > 0 ? [{ type: "hardBreak" }] : []),
        ...(piece === ""
          ? []
          : [
              { type: "text", text: piece, ...(marks.length ? { marks } : {}) },
            ]),
      ]);
  });
}

function paragraph(content: Node[]): Node {
  return content.length > 0
    ? { type: "paragraph", content }
    : { type: "paragraph" };
}

function blockNode(block: PortableTextBlock, warnings: string[]): Node | null {
  const content = textNodes(block, warnings);
  if (content.length === 0) return null;
  const level = HEADING_LEVEL[block.style ?? "normal"];
  if (level) return { type: "heading", attrs: { level }, content };
  if (block.style === "blockquote")
    return { type: "blockquote", content: [paragraph(content)] };
  return paragraph(content);
}

/**
 * The Portable Text body of a Sanity devotional as the blog's Tiptap JSON (D-32 whitelist): bullet
 * and numbered runs become lists, images become figures with the media id already uploaded (by
 * URL), and anything else is dropped with a warning. The result is validated by the contract.
 */
export function portableTextToTiptap(
  blocks: readonly PortableTextBlock[],
  mediaIdByUrl: ReadonlyMap<string, string>,
): ConvertedBody {
  const warnings: string[] = [];
  const content: Node[] = [];
  // Declared through `as` so TS does not narrow it to `null`: closeList() reassigns it.
  let list = null as { type: string; items: Node[] } | null;
  const closeList = () => {
    if (list) content.push({ type: list.type, content: list.items });
    list = null;
  };

  for (const block of blocks) {
    if (block._type === "block" && block.listItem) {
      const type = block.listItem === "number" ? "orderedList" : "bulletList";
      if (list?.type !== type) {
        closeList();
        list = { type, items: [] };
      }
      const items = textNodes(block, warnings);
      if (items.length > 0)
        list.items.push({ type: "listItem", content: [paragraph(items)] });
      continue;
    }
    closeList();
    if (block._type === "block") {
      const node = blockNode(block, warnings);
      if (node) content.push(node);
      continue;
    }
    if (block._type === "image") {
      const mediaId = block.url ? mediaIdByUrl.get(block.url) : undefined;
      if (mediaId) {
        content.push({
          type: "figure",
          attrs: { mediaId, alt: block.alt ?? "", aspect: "landscape" },
        });
      } else {
        warnings.push("Dropped an image that could not be uploaded");
      }
      continue;
    }
    warnings.push(`Dropped a "${block._type}" block`);
  }
  closeList();

  const doc = blogRichTextDocSchema.parse({
    type: "doc",
    content: content.length > 0 ? content : [{ type: "paragraph" }],
  });
  return { doc, warnings };
}

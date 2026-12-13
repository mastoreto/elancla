/** How a block of Scripture is laid out: prose, a poetry line (indented or not) or a psalm title. */
export type BibleBlockKind = "paragraph" | "poetry" | "poetryIndent" | "title";

export interface BibleSpan {
  text: string;
  /** Set on the verse label itself ("28"): the number the reader shows before the verse. */
  verse?: number;
  /** Words of Jesus. */
  jesus?: boolean;
  /** "Señor" for the divine name, written in small caps. */
  smallCaps?: boolean;
  italic?: boolean;
}

export interface BibleBlock {
  kind: BibleBlockKind;
  spans: BibleSpan[];
}

const BLOCK_KINDS: Readonly<Record<string, BibleBlockKind>> = {
  p: "paragraph",
  m: "paragraph",
  pi: "paragraph",
  q: "poetry",
  q1: "poetry",
  q2: "poetryIndent",
  q3: "poetryIndent",
  d: "title",
};

const ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

const TOKEN = /<(\/?)(div|span)([^>]*)>|([^<]+)/g;

function decode(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|\w+);/gi, (match, code: string) => {
    if (code.startsWith("#x"))
      return String.fromCodePoint(Number.parseInt(code.slice(2), 16));
    if (code.startsWith("#"))
      return String.fromCodePoint(Number(code.slice(1)));
    return ENTITIES[code] ?? match;
  });
}

const classOf = (attributes: string): string =>
  attributes.match(/class="([^"]*)"/)?.[1] ?? "";

/**
 * The blocks of a chapter from the HTML YouVersion's API returns (`format=html`): only `div` and
 * `span` with USFM classes. Anything it does not know (notes, unknown classes) becomes plain text.
 */
export function parseYouVersionChapter(html: string): BibleBlock[] {
  const blocks: BibleBlock[] = [];
  const spanClasses: string[] = [];
  let block: BibleBlock | null = null;

  for (const [, closing, tag, attributes = "", rawText] of html.matchAll(
    TOKEN,
  )) {
    if (rawText !== undefined) {
      const text = decode(rawText);
      const marks = new Set(spanClasses);
      if (marks.has("yv-v") || (!block && text.trim() === "")) continue;
      if (!block) {
        block = { kind: "paragraph", spans: [] };
        blocks.push(block);
      }
      block.spans.push(
        marks.has("yv-vlbl")
          ? { text: text.trim(), verse: Number(text.trim()) }
          : {
              text,
              ...(marks.has("wj") && { jesus: true }),
              ...((marks.has("nd") || marks.has("sc")) && { smallCaps: true }),
              ...(marks.has("it") && { italic: true }),
            },
      );
      continue;
    }
    if (tag === "span") {
      if (closing) spanClasses.pop();
      else spanClasses.push(classOf(attributes));
      continue;
    }
    if (closing) {
      block = null;
      continue;
    }
    const kind = BLOCK_KINDS[classOf(attributes)];
    if (kind) {
      block = { kind, spans: [] };
      blocks.push(block);
    }
  }
  return blocks.filter((item) =>
    item.spans.some((span) => span.text.trim() !== ""),
  );
}

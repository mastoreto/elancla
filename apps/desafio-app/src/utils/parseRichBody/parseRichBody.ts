/*
 * The body of a devotional is a Tiptap JSON document (the blog's rich text, not HTML). This turns
 * it into a small typed model the native renderer draws. Safe by construction like the web's
 * renderer: only the nodes and marks below survive, links must be http(s)/mailto, and the input is
 * `unknown`, so every access is checked.
 */

export interface InlineSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  href?: string;
}

export interface LinkCardItem {
  href: string;
  title: string;
  description?: string;
  sourceLabel?: string;
}

export type RichBlock =
  | { type: 'paragraph'; spans: InlineSpan[] }
  | { type: 'heading'; level: 2 | 3; spans: InlineSpan[] }
  | { type: 'list'; ordered: boolean; items: InlineSpan[][] }
  | { type: 'quote'; paragraphs: InlineSpan[][] }
  | { type: 'rule' }
  | { type: 'verse'; spans: InlineSpan[]; reference?: string }
  | { type: 'pullquote'; spans: InlineSpan[]; cite?: string }
  | {
      type: 'figure';
      url: string;
      width: number;
      height: number;
      alt: string;
      caption?: string;
    }
  | { type: 'video'; youtubeId: string; title: string; caption?: string }
  | { type: 'note'; label?: string; paragraphs: InlineSpan[][] }
  | { type: 'linkCards'; items: LinkCardItem[] };

type Dict = Record<string, unknown>;

const MAX_DEPTH = 12;
const SAFE_LINK = /^(https?:|mailto:)/i;
const CARD_LINK = /^https?:\/\//i;
const IMAGE_URL = /^(https?:\/\/|\/(?!\/))/i;
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const LINK_CARDS_MAX = 6;
const LAST_CONTROL_CODE = 0x1f;
const DELETE_CODE = 0x7f;

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function childrenOf(node: Dict): unknown[] {
  return Array.isArray(node.content) ? node.content : [];
}

function attrsOf(node: Dict): Dict {
  return isDict(node.attrs) ? node.attrs : {};
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

// Browsers drop control characters inside a scheme (`java\nscript:`), so they are refused.
function hasControlCharacters(value: string): boolean {
  return [...value].some((character) => {
    const code = character.charCodeAt(0);
    return code <= LAST_CONTROL_CODE || code === DELETE_CODE;
  });
}

function safeUrl(value: unknown, scheme: RegExp): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return hasControlCharacters(trimmed) || !scheme.test(trimmed)
    ? undefined
    : trimmed;
}

function positiveInteger(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
    ? value
    : undefined;
}

function spanOf(node: unknown): InlineSpan | null {
  if (!isDict(node)) return null;
  if (node.type === 'hardBreak') return { text: '\n' };
  if (node.type !== 'text' || typeof node.text !== 'string') return null;
  const span: InlineSpan = { text: node.text };
  const marks = Array.isArray(node.marks) ? node.marks : [];
  for (const mark of marks) {
    if (!isDict(mark)) continue;
    if (mark.type === 'bold') span.bold = true;
    else if (mark.type === 'italic') span.italic = true;
    else if (mark.type === 'link' && span.href === undefined) {
      const href = safeUrl(attrsOf(mark).href, SAFE_LINK);
      if (href) span.href = href;
    }
  }
  return span;
}

function spansOf(node: Dict): InlineSpan[] {
  return childrenOf(node)
    .map(spanOf)
    .filter((span): span is InlineSpan => span !== null);
}

/** The paragraphs inside a container (a quote or a note), one span list each. */
function paragraphsOf(node: Dict, depth: number): InlineSpan[][] {
  return childrenOf(node).flatMap((child) => {
    if (!isDict(child) || depth > MAX_DEPTH) return [];
    if (child.type === 'paragraph' || child.type === 'heading')
      return [spansOf(child)];
    if (child.type === 'blockquote') return paragraphsOf(child, depth + 1);
    return [];
  });
}

function listItemsOf(node: Dict, depth: number): InlineSpan[][] {
  return childrenOf(node)
    .filter((item): item is Dict => isDict(item) && item.type === 'listItem')
    .map((item) =>
      paragraphsOf(item, depth + 1).flatMap((spans, index) =>
        index === 0 ? spans : [{ text: '\n' }, ...spans]
      )
    );
}

function figureOf(node: Dict): RichBlock | null {
  const attrs = attrsOf(node);
  const image = isDict(attrs.image) ? attrs.image : null;
  const url = image ? safeUrl(image.url, IMAGE_URL) : undefined;
  const width = positiveInteger(image?.width);
  const height = positiveInteger(image?.height);
  if (!url || !width || !height) return null;
  return {
    type: 'figure',
    url,
    width,
    height,
    alt: typeof attrs.alt === 'string' ? attrs.alt : '',
    caption: text(attrs.caption),
  };
}

function videoOf(node: Dict): RichBlock | null {
  const attrs = attrsOf(node);
  const id = typeof attrs.youtubeId === 'string' ? attrs.youtubeId : '';
  if (!YOUTUBE_ID.test(id)) return null;
  return {
    type: 'video',
    youtubeId: id,
    title: text(attrs.title) ?? 'YouTube',
    caption: text(attrs.caption),
  };
}

function linkCardsOf(node: Dict): RichBlock | null {
  const items = attrsOf(node).items;
  if (!Array.isArray(items)) return null;
  const cards = items
    .slice(0, LINK_CARDS_MAX)
    .flatMap((item): LinkCardItem[] => {
      if (!isDict(item)) return [];
      const href = safeUrl(item.href, CARD_LINK);
      const title = text(item.title);
      if (!href || !title) return [];
      return [
        {
          href,
          title,
          description: text(item.description),
          sourceLabel: text(item.sourceLabel),
        },
      ];
    });
  return cards.length > 0 ? { type: 'linkCards', items: cards } : null;
}

function blockOf(node: unknown, depth: number): RichBlock | null {
  if (!isDict(node) || depth > MAX_DEPTH) return null;
  switch (node.type) {
    case 'paragraph':
      return { type: 'paragraph', spans: spansOf(node) };
    case 'heading':
      return {
        type: 'heading',
        level: attrsOf(node).level === 3 ? 3 : 2,
        spans: spansOf(node),
      };
    case 'bulletList':
    case 'orderedList':
      return {
        type: 'list',
        ordered: node.type === 'orderedList',
        items: listItemsOf(node, depth),
      };
    case 'blockquote':
      return { type: 'quote', paragraphs: paragraphsOf(node, depth + 1) };
    case 'horizontalRule':
      return { type: 'rule' };
    case 'verse':
      return {
        type: 'verse',
        spans: spansOf(node),
        reference: text(attrsOf(node).reference),
      };
    case 'pullquote':
      return {
        type: 'pullquote',
        spans: spansOf(node),
        cite: text(attrsOf(node).cite),
      };
    case 'figure':
      return figureOf(node);
    case 'video':
      return videoOf(node);
    case 'note':
      return {
        type: 'note',
        label: text(attrsOf(node).label),
        paragraphs: paragraphsOf(node, depth + 1),
      };
    case 'linkCards':
      return linkCardsOf(node);
    default:
      return null;
  }
}

/** The blocks of a rich text document; anything that is not a valid `doc` gives no blocks. */
export function parseRichBody(doc: unknown): RichBlock[] {
  if (!isDict(doc) || doc.type !== 'doc') return [];
  return childrenOf(doc)
    .map((node) => blockOf(node, 1))
    .filter((block): block is RichBlock => block !== null);
}

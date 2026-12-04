import {
  RICH_TEXT_HREF_PATTERN,
  type RichTextBlock,
  type RichTextInline,
  type RichTextMark,
} from "@ancla/contracts";
import { Heading, Hr, Link } from "@react-email/components";
import { type CSSProperties, Fragment, type ReactNode } from "react";
import { emailColors, emailStyles } from "../theme";

type RichTextListItem = Extract<
  RichTextBlock,
  { type: "bulletList" }
>["content"][number];

interface RichTextEmailProps {
  /** The document the editor saved (already validated by the contracts). */
  content: readonly RichTextBlock[];
}

const styles = {
  paragraph: { ...emailStyles.text, margin: "0 0 16px" },
  heading2: { ...emailStyles.headingSmall, margin: "24px 0 12px" },
  heading3: {
    ...emailStyles.sectionTitle,
    fontSize: "17px",
    margin: "20px 0 10px",
  },
  list: {
    color: emailColors.tintaSuave,
    fontSize: "15px",
    lineHeight: "1.6",
    margin: "0 0 16px",
    paddingLeft: "22px",
  },
  item: { margin: "0 0 6px" },
  itemText: { margin: 0 },
  quote: {
    borderLeft: `3px solid ${emailColors.oro}`,
    margin: "0 0 16px",
    padding: "2px 0 2px 16px",
  },
  link: { color: emailColors.granada, textDecoration: "underline" },
  rule: emailStyles.rule,
} satisfies Record<string, CSSProperties>;

function applyMark(
  node: ReactNode,
  mark: RichTextMark,
  key: string,
): ReactNode {
  if (mark.type === "bold") return <strong key={key}>{node}</strong>;
  if (mark.type === "italic") return <em key={key}>{node}</em>;
  // Only web and mail links; anything else stays as plain text.
  if (!RICH_TEXT_HREF_PATTERN.test(mark.attrs.href)) return node;
  return (
    <Link href={mark.attrs.href} key={key} style={styles.link}>
      {node}
    </Link>
  );
}

function renderInline(inline: RichTextInline, index: number): ReactNode {
  if (inline.type === "hardBreak") return <br key={`br-${index}`} />;
  return (inline.marks ?? []).reduce<ReactNode>(
    (node, mark, markIndex) => applyMark(node, mark, `${index}-${markIndex}`),
    inline.text,
  );
}

function renderInlines(
  content: readonly RichTextInline[] | undefined,
): ReactNode[] {
  // The document is rendered once and never reordered, so the position is a stable key.
  return (content ?? []).map((inline, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: static document, never reordered
    <Fragment key={`${inline.type}-${index}`}>
      {renderInline(inline, index)}
    </Fragment>
  ));
}

function renderItem(item: RichTextListItem, index: number): ReactNode {
  return (
    <li key={`item-${index}`} style={styles.item}>
      {renderBlocks(item.content, styles.itemText)}
    </li>
  );
}

function renderBlock(
  block: RichTextBlock,
  index: number,
  paragraphStyle: CSSProperties,
): ReactNode {
  const key = `${block.type}-${index}`;
  switch (block.type) {
    case "paragraph":
      // An empty paragraph keeps its height instead of collapsing.
      return (
        <p key={key} style={paragraphStyle}>
          {block.content?.length ? renderInlines(block.content) : " "}
        </p>
      );
    case "heading":
      return (
        <Heading
          as={block.attrs.level === 2 ? "h2" : "h3"}
          key={key}
          style={block.attrs.level === 2 ? styles.heading2 : styles.heading3}
        >
          {renderInlines(block.content)}
        </Heading>
      );
    case "horizontalRule":
      return <Hr key={key} style={styles.rule} />;
    case "blockquote":
      return (
        <blockquote key={key} style={styles.quote}>
          {renderBlocks(block.content, styles.itemText)}
        </blockquote>
      );
    case "bulletList":
      return (
        <ul key={key} style={styles.list}>
          {block.content.map(renderItem)}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key} style={styles.list}>
          {block.content.map(renderItem)}
        </ol>
      );
  }
}

function renderBlocks(
  content: readonly RichTextBlock[],
  paragraphStyle: CSSProperties,
): ReactNode[] {
  return content.map((block, index) =>
    renderBlock(block, index, paragraphStyle),
  );
}

/** A `RichTextDoc` as react-email elements: paragraphs, headings, lists, quotes, marks and links. */
export function RichTextEmail({ content }: RichTextEmailProps) {
  return <>{renderBlocks(content, styles.paragraph)}</>;
}

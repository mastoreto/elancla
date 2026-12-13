import type { BibleBlock, BibleSpan } from '@ancla/content/bibleText';
import { cn } from '@ancla/utils';

/*
 * A chapter as HTML, the same on the server and in the browser (when the visitor switches the
 * version). Each verse is a `[data-verse]` span (several when it runs across paragraphs), which
 * the reader marks with `data-mark` (today's reading), `data-highlight` and `data-selected`.
 */

const bibleText = {
  block: {
    paragraph: cn('mt-3 first:mt-0'),
    poetry: cn('pl-4 [&+p:not([data-kind^=poetry])]:mt-3'),
    poetryIndent: cn('pl-8 [&+p:not([data-kind^=poetry])]:mt-3'),
    title: cn(
      'mt-3 text-[0.85em] font-semibold text-challenge-bark italic first:mt-0'
    ),
  },
  verse: cn(
    'group/verse cursor-pointer rounded-md box-decoration-clone',
    'data-[mark=reading]:bg-challenge-sun-tint',
    'data-[mark=key]:bg-challenge-sun data-[mark=key]:shadow-[0_0_0_3px_var(--color-challenge-sun)]',
    'data-[highlight=sun]:bg-challenge-sun/70 data-[highlight=sky]:bg-challenge-sky/50',
    'data-[highlight=ember]:bg-challenge-ember/45',
    'data-[selected=true]:underline data-[selected=true]:decoration-2 data-[selected=true]:decoration-dotted',
    'data-[selected=true]:underline-offset-4'
  ),
  number: cn(
    'mr-1 text-xs font-extrabold text-challenge-bark group-data-[mark=key]/verse:text-challenge-ink'
  ),
  smallCaps: cn('[font-variant-caps:small-caps]'),
  italic: cn('italic'),
} satisfies Record<string, unknown>;

const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"]/g, (character) => ESCAPES[character] ?? character);

function renderSpan(span: BibleSpan): string {
  const text = escapeHtml(span.text);
  const classes = cn(
    span.smallCaps && bibleText.smallCaps,
    span.italic && bibleText.italic
  );
  return classes ? `<span class="${classes}">${text}</span>` : text;
}

function renderBlock(
  block: BibleBlock,
  startVerse: number | null
): {
  html: string;
  lastVerse: number | null;
} {
  let verse = startVerse;
  let open = false;
  let html = '';
  const openVerse = (number: number) =>
    `<span class="${bibleText.verse}" data-verse="${number}">`;
  for (const span of block.spans) {
    if (span.verse !== undefined) {
      if (open) html += '</span>';
      verse = span.verse;
      html += `${openVerse(verse)}<sup class="${bibleText.number}">${span.verse}</sup>`;
      open = true;
      continue;
    }
    // A verse that started in an earlier block goes on in this one.
    if (!open && verse !== null && block.kind !== 'title') {
      html += openVerse(verse);
      open = true;
    }
    html += renderSpan(span);
  }
  if (open) html += '</span>';
  return {
    html: `<p class="${bibleText.block[block.kind]}" data-kind="${block.kind}">${html}</p>`,
    lastVerse: verse,
  };
}

/** The chapter's paragraphs, poetry lines and titles as HTML (the text is escaped). */
export function renderBibleBlocks(blocks: readonly BibleBlock[]): string {
  let verse: number | null = null;
  return blocks
    .map((block) => {
      const rendered = renderBlock(block, verse);
      verse = rendered.lastVerse;
      return rendered.html;
    })
    .join('');
}

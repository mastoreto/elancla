import { describe, expect, test } from 'bun:test';
import { parseRichBody } from './parseRichBody';

const doc = (...content: unknown[]) => ({ type: 'doc', content });
const paragraph = (...content: unknown[]) => ({ type: 'paragraph', content });

describe('parseRichBody', () => {
  test('keeps text, marks and safe links', () => {
    const blocks = parseRichBody(
      doc(
        paragraph({
          type: 'text',
          text: 'Hola',
          marks: [
            { type: 'bold' },
            { type: 'link', attrs: { href: 'https://a.test' } },
          ],
        })
      )
    );
    expect(blocks).toEqual([
      {
        type: 'paragraph',
        spans: [{ text: 'Hola', bold: true, href: 'https://a.test' }],
      },
    ]);
  });

  test('drops unsafe links and unknown nodes', () => {
    const blocks = parseRichBody(
      doc(
        paragraph({
          type: 'text',
          text: 'x',
          marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
        }),
        { type: 'script', content: [] }
      )
    );
    expect(blocks).toEqual([{ type: 'paragraph', spans: [{ text: 'x' }] }]);
  });

  test('reads the blog nodes: verse, figure, video, note and link cards', () => {
    const blocks = parseRichBody(
      doc(
        {
          type: 'verse',
          attrs: { reference: 'Juan 3:16' },
          content: [{ type: 'text', text: 'Porque de tal manera' }],
        },
        {
          type: 'figure',
          attrs: {
            image: { url: '/m/a.webp', width: 10, height: 5 },
            alt: 'a',
          },
        },
        {
          type: 'figure',
          attrs: { image: { url: 'javascript:x', width: 1, height: 1 } },
        },
        { type: 'video', attrs: { youtubeId: 'dQw4w9WgXcQ' } },
        { type: 'video', attrs: { youtubeId: 'bad' } },
        {
          type: 'note',
          attrs: { label: 'Nota' },
          content: [paragraph({ type: 'text', text: 'n' })],
        },
        {
          type: 'linkCards',
          attrs: {
            items: [
              { href: 'https://a.test', title: 'A' },
              { href: 'mailto:a@b.co', title: 'B' },
            ],
          },
        }
      )
    );
    expect(blocks.map((block) => block.type)).toEqual([
      'verse',
      'figure',
      'video',
      'note',
      'linkCards',
    ]);
    expect(blocks[4]).toEqual({
      type: 'linkCards',
      items: [{ href: 'https://a.test', title: 'A' }],
    });
  });

  test('flattens list items and rejects non documents', () => {
    const blocks = parseRichBody(
      doc({
        type: 'orderedList',
        content: [
          {
            type: 'listItem',
            content: [paragraph({ type: 'text', text: 'uno' })],
          },
        ],
      })
    );
    expect(blocks).toEqual([
      { type: 'list', ordered: true, items: [[{ text: 'uno' }]] },
    ]);
    expect(parseRichBody(null)).toEqual([]);
    expect(parseRichBody({ type: 'paragraph' })).toEqual([]);
  });
});

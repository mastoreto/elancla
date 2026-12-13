import { describe, expect, test } from 'bun:test';
import { renderBibleBlocks } from './renderBibleBlocks';

describe('renderBibleBlocks', () => {
  test('wraps every verse with its number and escapes the text', () => {
    const html = renderBibleBlocks([
      {
        kind: 'paragraph',
        spans: [{ text: '1', verse: 1 }, { text: 'A <b> & c' }],
      },
    ]);
    expect(html).toContain('data-verse="1"');
    expect(html).toContain('>1</sup>');
    expect(html).toContain('A &lt;b&gt; &amp; c');
  });

  test('continues a verse into the next block', () => {
    const html = renderBibleBlocks([
      {
        kind: 'poetry',
        spans: [{ text: '2', verse: 2 }, { text: 'una línea' }],
      },
      { kind: 'poetryIndent', spans: [{ text: 'y la otra' }] },
    ]);
    expect(html.match(/data-verse="2"/g)).toHaveLength(2);
  });

  test('draws small caps', () => {
    const html = renderBibleBlocks([
      {
        kind: 'paragraph',
        spans: [
          { text: '1', verse: 1 },
          { text: 'Señor', smallCaps: true },
        ],
      },
    ]);
    expect(html).toContain('small-caps');
  });
});

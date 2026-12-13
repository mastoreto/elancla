import { expect, test } from 'bun:test';
import { quoteVerses } from './quoteVerses';

test('joins the text of a verse range across paragraphs', () => {
  const blocks = [
    {
      kind: 'paragraph' as const,
      spans: [{ text: '27', verse: 27 }, { text: 'Antes. ' }],
    },
    {
      kind: 'paragraph' as const,
      spans: [
        { text: '28', verse: 28 },
        { text: 'Vengan a Mí, ' },
        { text: 'todos.', jesus: true },
        { text: '29', verse: 29 },
        { text: ' Lleven' },
      ],
    },
  ];
  expect(quoteVerses(blocks, 28, 28)).toBe('Vengan a Mí, todos.');
  expect(quoteVerses(blocks, 28, 29)).toBe('Vengan a Mí, todos. Lleven');
});

test('keeps words apart where a paragraph ends without a space', () => {
  const blocks = [
    {
      kind: 'paragraph' as const,
      spans: [{ text: '1', verse: 1 }, { text: 'de Dios:' }],
    },
    { kind: 'paragraph' as const, spans: [{ text: 'A los santos' }] },
  ];
  expect(quoteVerses(blocks, 1, 1)).toBe('de Dios: A los santos');
});

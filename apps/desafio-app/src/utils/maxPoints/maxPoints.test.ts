import { expect, test } from 'bun:test';
import { maxPoints } from './maxPoints';

test('reading, quiz and every hit at the hardest level', () => {
  expect(maxPoints('article', false)).toBe(10);
  // 10 reading + 5 quiz + 5 questions × 10
  expect(maxPoints('article', true)).toBe(65);
  expect(maxPoints('quiz', true)).toBe(55);
});

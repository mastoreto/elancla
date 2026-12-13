import { expect, test } from 'bun:test';
import { dayRowState } from './dayRowState';

test('maps the day status to the look of its row', () => {
  expect(
    dayRowState({ status: 'future', hasQuiz: false, answered: false })
  ).toBe('locked');
  expect(dayRowState({ status: 'today', hasQuiz: true, answered: false })).toBe(
    'today'
  );
  expect(
    dayRowState({ status: 'missed', hasQuiz: false, answered: false })
  ).toBe('missed');
  expect(dayRowState({ status: 'read', hasQuiz: true, answered: false })).toBe(
    'read'
  );
  expect(dayRowState({ status: 'read', hasQuiz: true, answered: true })).toBe(
    'done'
  );
  expect(dayRowState({ status: 'read', hasQuiz: false, answered: false })).toBe(
    'done'
  );
});

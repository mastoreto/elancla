import { expect, test } from 'bun:test';
import { bookGroups } from './bookGroups';

test('splits the 66 books into the picker groups', () => {
  const groups = bookGroups();
  expect(groups.flatMap((group) => group.books)).toHaveLength(66);
  expect(
    groups
      .find((group) => group.group === 'gospels')
      ?.books.map((book) => book.code)
  ).toEqual(['Matt', 'Mark', 'Luke', 'John']);
  expect(groups.find((group) => group.group === 'acts')?.books[0]?.code).toBe(
    'Acts'
  );
  expect(
    groups.find((group) => group.group === 'general')?.books.at(-1)?.code
  ).toBe('Rev');
});

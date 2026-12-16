/** True when what the person typed is the confirmation word (ignoring case and edge spaces). */
export function isDeleteConfirmation(typed: string, word: string): boolean {
  const expected = word.trim().toLocaleUpperCase();
  return expected.length > 0 && typed.trim().toLocaleUpperCase() === expected;
}

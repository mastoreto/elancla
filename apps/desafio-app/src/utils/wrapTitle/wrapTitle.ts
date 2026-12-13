const NBSP = ' ';

/**
 * A title the CMS glued with non-breaking spaces ("abundancia de Su Gracia") wraps on a phone only
 * where it can: inside a word. This frees them and keeps just the last two words together, so no
 * word is left alone on the last line.
 */
export function wrapTitle(title: string): string {
  const words = title.replaceAll(NBSP, ' ').trim().split(/\s+/);
  if (words.length < 3) return words.join(' ');
  const last = words.pop() ?? '';
  return `${words.join(' ')}${NBSP}${last}`;
}

/** How the picker groups the books: each group runs from its first to its last book (OSIS codes). */
export const BOOK_GROUPS = [
  { id: 'law', testament: 'old', from: 'Gen', to: 'Deut' },
  { id: 'history', testament: 'old', from: 'Josh', to: 'Esth' },
  { id: 'poetry', testament: 'old', from: 'Job', to: 'Song' },
  { id: 'majorProphets', testament: 'old', from: 'Isa', to: 'Dan' },
  { id: 'minorProphets', testament: 'old', from: 'Hos', to: 'Mal' },
  { id: 'gospels', testament: 'new', from: 'Matt', to: 'John' },
  { id: 'paul', testament: 'new', from: 'Acts', to: 'Phlm' },
  { id: 'general', testament: 'new', from: 'Heb', to: 'Rev' },
] as const;

export type BookGroupId = (typeof BOOK_GROUPS)[number]['id'];
export type Testament = (typeof BOOK_GROUPS)[number]['testament'];

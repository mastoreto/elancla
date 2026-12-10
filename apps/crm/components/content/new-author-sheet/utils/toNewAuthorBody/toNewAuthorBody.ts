import type { EditablePersonContext, UpsertPersonProfileBody } from "@ancla/contracts";

interface NewAuthorInput {
  name: string;
  /** Optional; an author without one is saved with no role translations. */
  title: string;
  context: EditablePersonContext;
  defaultLocale: string;
}

/** The person to create for a new author: just the name and the author role, shown on the site. */
export function toNewAuthorBody({
  name,
  title,
  context,
  defaultLocale,
}: NewAuthorInput): UpsertPersonProfileBody {
  const trimmedTitle = title.trim();
  return {
    name: name.trim(),
    photoId: null,
    userId: null,
    translations: {},
    roles: [
      {
        context,
        visible: true,
        order: 0,
        translations: trimmedTitle ? { [defaultLocale]: { title: trimmedTitle, stats: [] } } : {},
      },
    ],
  };
}

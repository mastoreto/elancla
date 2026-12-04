export interface EmphasisParts {
  before: string;
  emphasis: string;
  after: string;
}

/** Cuts `title` around its emphasis word so the page can paint it red; no match: all `before`. */
export function splitEmphasis(title: string, emphasis: string): EmphasisParts {
  const start = emphasis ? title.indexOf(emphasis) : -1;
  if (start < 0) return { before: title, emphasis: '', after: '' };
  return {
    before: title.slice(0, start),
    emphasis,
    after: title.slice(start + emphasis.length),
  };
}

/** A tiny element builder for the panels the admin scripts draw (text only: nothing is parsed as HTML). */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function append(
  parent: HTMLElement,
  ...children: (Node | null)[]
): void {
  for (const child of children) if (child) parent.append(child);
}

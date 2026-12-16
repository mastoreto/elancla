import type { GraceNoticeKind } from '@ancla/contracts/challenges/streakGrace';

/** Shows the one notice of `kind` inside every `[data-grace-notice]` of `scope`; `null` hides them. */
export function showGraceNotice(
  scope: ParentNode,
  kind: GraceNoticeKind | null
): void {
  for (const notice of scope.querySelectorAll<HTMLElement>(
    '[data-grace-notice]'
  )) {
    notice.hidden = kind === null;
    for (const text of notice.querySelectorAll<HTMLElement>(
      '[data-grace-kind]'
    ))
      text.hidden = text.dataset.graceKind !== kind;
  }
}

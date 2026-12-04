// Links to page sections (the nav's `/#doctrinas`, `/#domingo`…) glide instead of jumping. It
// listens in the capture phase so it runs before Astro's router, which would jump instantly.
// From another page it goes home first and the home glides once its pinned sections are laid out
// (`arriveAtPendingSection`, called by the landing).
import { navigate } from 'astro:transitions/client';
import { getLenis } from 'src/scripts/lenis';
import { resolveSectionLink } from './resolveSectionLink';

const PENDING_KEY = 'ancla:pending-section';
const GLIDE_SECONDS = 1.4;
const SETTLE_SECONDS = 0.5;
/** Landing sections move with scroll-linked transforms, so the first aim can land a bit off. */
const SETTLE_TOLERANCE_PX = 2;

const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Document offset from the layout boxes: unlike a rect, scroll-linked transforms don't move it. */
function layoutTop(element: HTMLElement): number {
  let top = 0;
  for (
    let node: HTMLElement | null = element;
    node;
    node = node.offsetParent as HTMLElement | null
  ) {
    top += node.offsetTop;
  }
  return top;
}

export function glideToSection(target: HTMLElement): void {
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(layoutTop(target), {
      offset: 0,
      duration: GLIDE_SECONDS,
      // The target is measured when the glide starts; a short second glide fixes what moved.
      onComplete: () => {
        if (Math.abs(target.getBoundingClientRect().top) <= SETTLE_TOLERANCE_PX)
          return;
        lenis.scrollTo(target, { offset: 0, duration: SETTLE_SECONDS });
      },
    });
    return;
  }
  target.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  });
}

function rememberPending(id: string): void {
  try {
    sessionStorage.setItem(PENDING_KEY, id);
  } catch {
    // Storage blocked: the home opens at the top.
  }
}

/** The section to glide to on arrival: the one a nav click left, or the hash of a direct link. */
function takePendingSection(): string | null {
  let pending: string | null = null;
  try {
    pending = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Storage blocked: fall back to the hash.
  }
  if (pending) return pending;
  return window.location.hash.length > 1
    ? decodeURIComponent(window.location.hash.slice(1))
    : null;
}

/** Called by the landing when its sections are ready: glide to the pending section, if any. */
export function arriveAtPendingSection(): void {
  const id = takePendingSection();
  const target = id ? document.getElementById(id) : null;
  if (!target) return;
  window.history.replaceState(
    window.history.state,
    '',
    `#${encodeURIComponent(target.id)}`
  );
  glideToSection(target);
}

function onClick(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(
    'a[href*="#"]'
  );
  if (!link || link.target === '_blank' || link.hasAttribute('download'))
    return;
  const resolved = resolveSectionLink(link.href, window.location.href);
  if (!resolved) return;

  if (resolved.kind === 'home') {
    event.preventDefault();
    rememberPending(resolved.id);
    void navigate(resolved.path);
    return;
  }
  // Only the home glides here (Lenis); other pages keep their own section scroll (blog index,
  // content pages, which allow for the fixed nav).
  const target = document.getElementById(resolved.id);
  if (!target || !getLenis()) return;
  event.preventDefault();
  window.history.replaceState(
    window.history.state,
    '',
    `#${encodeURIComponent(resolved.id)}`
  );
  // One frame later: the mobile menu closes on this same click and gives the scroll back.
  requestAnimationFrame(() => glideToSection(target));
}

// The module runs once per tab (the router keeps `document` across pages), so a flag here is enough.
let bound = false;

export function initSectionLinks(): void {
  if (bound) return;
  bound = true;
  document.addEventListener('click', onClick, true);
}

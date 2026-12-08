/** Where the eye rests: the anchor nearest this height (share of the viewport) gets the star. */
const FOCUS_LINE = 0.45;
/** Share of the remaining distance covered each frame: a soft glide. */
const EASE = 0.12;
const GAP = 14;
const EDGE = 8;

interface Point {
  x: number;
  y: number;
}

/** The anchor closest to the focus line among those on screen. */
function activeAnchor(anchors: HTMLElement[]): HTMLElement | null {
  const focus = window.innerHeight * FOCUS_LINE;
  let best: HTMLElement | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const anchor of anchors) {
    const rect = anchor.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
    const distance = Math.abs(rect.top + rect.height / 2 - focus);
    if (distance < bestDistance) {
      best = anchor;
      bestDistance = distance;
    }
  }
  return best;
}

/** `left`: beside the element's first line; `above`: over its top-right corner. */
function targetFor(anchor: HTMLElement, size: number): Point {
  const rect = anchor.getBoundingClientRect();
  const raw =
    anchor.dataset.starAnchor === 'above'
      ? { x: rect.right - size * 1.2, y: rect.top - size * 0.3 }
      : { x: rect.left - size - GAP, y: rect.top + 4 };
  return {
    x: Math.min(Math.max(raw.x, EDGE), window.innerWidth - size - EDGE),
    y: raw.y,
  };
}

/** Starts the glide loop; with reduced motion the star jumps instead of gliding. */
export function mountGuideStar(): void {
  const star = document.querySelector<HTMLElement>('[data-guide-star]');
  const anchors = Array.from(
    document.querySelectorAll<HTMLElement>('[data-star-anchor]')
  );
  if (!star || anchors.length === 0) return;
  const ease = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 1
    : EASE;
  const position: Point = { x: window.innerWidth / 2, y: -100 };
  let frame = 0;

  const tick = (): void => {
    const anchor = activeAnchor(anchors);
    if (anchor) {
      const target = targetFor(anchor, star.getBoundingClientRect().width);
      position.x += (target.x - position.x) * ease;
      position.y += (target.y - position.y) * ease;
      star.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
    }
    star.style.opacity = anchor ? '1' : '0';
    frame = requestAnimationFrame(tick);
  };

  star.hidden = false;
  frame = requestAnimationFrame(tick);
  document.addEventListener(
    'astro:before-swap',
    () => cancelAnimationFrame(frame),
    { once: true }
  );
}

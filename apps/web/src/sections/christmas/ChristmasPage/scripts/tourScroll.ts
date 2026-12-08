import { STORY_END_EVENT } from '../data/storyEvents';

/**
 * Scroll life of the invitation: each `[data-reveal]` block rises in as it enters, and the
 * shepherds and wise men walk towards the star while their band crosses the screen.
 * With reduced motion everything stays in place.
 */
export async function mountTourScroll(): Promise<void> {
  const invitation = document.querySelector<HTMLElement>('[data-invitation]');
  if (!invitation) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const { gsap, ScrollTrigger } = await import('src/scripts/lenis');
  const context = gsap.context(() => {
    for (const block of invitation.querySelectorAll('[data-reveal]')) {
      gsap.from(block, {
        autoAlpha: 0,
        y: 28,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: block, start: 'top 85%' },
      });
    }
    const band = invitation.querySelector('[data-walk-band]');
    if (band) {
      const walk = {
        trigger: band,
        start: 'top bottom',
        end: 'bottom 55%',
        scrub: true,
      };
      gsap.fromTo(
        '[data-walk="left"]',
        { x: -90 },
        { x: 0, ease: 'none', scrollTrigger: walk }
      );
      gsap.fromTo(
        '[data-walk="right"]',
        { x: 90 },
        { x: 0, ease: 'none', scrollTrigger: walk }
      );
      gsap.to(band.querySelectorAll('[data-bob]'), {
        y: -1.5,
        duration: 0.25,
        yoyo: true,
        repeat: -1,
        stagger: 0.1,
        ease: 'sine.inOut',
      });
    }
  }, invitation);

  // The story layer locks the page; measure again once it is gone.
  const remeasure = (): void => ScrollTrigger.refresh();
  document.addEventListener(STORY_END_EVENT, remeasure);
  document.addEventListener(
    'astro:before-swap',
    () => {
      document.removeEventListener(STORY_END_EVENT, remeasure);
      context.revert();
    },
    { once: true }
  );
}

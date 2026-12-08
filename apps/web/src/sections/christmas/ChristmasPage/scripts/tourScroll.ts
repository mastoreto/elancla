import { STORY_END_EVENT } from '../data/storyEvents';

/**
 * Camera shots over TourPath's 800×700 scene (its viewBox), in scroll order: the whole road,
 * then ever closer windows that follow the road's bends (left, right, centre) up to the stable.
 * The scene never moves; only the window looking at it does.
 */
const CAMERA_SHOTS = [
  '0 0 800 700',
  '100 152.5 520 455',
  '270 220 320 280',
  '305 256.25 180 157.5',
  '350 276.25 100 87.5',
];

/** The camera walks the road to the stable from the top to the bottom of the tour. */
function travelRoad(
  gsap: typeof import('gsap').gsap,
  invitation: HTMLElement
): void {
  const scene = invitation.querySelector('[data-tour-path]');
  if (!scene) return;
  const camera = gsap.timeline({
    defaults: { ease: 'sine.inOut' },
    scrollTrigger: {
      trigger: invitation,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1,
    },
  });
  for (const viewBox of CAMERA_SHOTS.slice(1)) {
    camera.to(scene, { attr: { viewBox }, duration: 1 });
  }
}

/**
 * Scroll life of the invitation: the camera travels the road, each `[data-reveal]` block rises
 * in as it enters, and the shepherds and wise men walk towards the star while their band
 * crosses the screen. With reduced motion everything stays in place.
 */
export async function mountTourScroll(): Promise<void> {
  const invitation = document.querySelector<HTMLElement>('[data-invitation]');
  if (!invitation) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const { gsap, ScrollTrigger } = await import('src/scripts/lenis');
  const context = gsap.context(() => {
    travelRoad(gsap, invitation);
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

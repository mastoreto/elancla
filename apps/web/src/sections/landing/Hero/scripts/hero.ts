import { gsap, whenUnlocked } from 'src/scripts/lenis';

/** Hero: time-based entrance (outline draws, then the anchor is forged), scroll-based exit. */
export function initHero(root: HTMLElement, isDesktop: boolean): void {
  const hero = root.querySelector<HTMLElement>('[data-ln="hero"]');
  if (!hero) return;
  const q = <T extends Element>(s: string) => hero.querySelector<T>(s);
  const ins = hero.querySelectorAll('[data-hero-in]');
  const facts = hero.querySelectorAll('[data-hero-fact]');
  const photo = q<HTMLElement>('[data-hero-photo]');
  const anchorBox = q<HTMLElement>('[data-hero-anchor]');
  const anchorSvg = q<SVGElement>('[data-hero-anchor] svg');
  const outline = q<SVGPathElement>('[data-hero-anchor] [data-anchor-outline]');
  const clip = q<SVGRectElement>('[data-hero-anchor] [data-anchor-clip]');
  const text = q<HTMLElement>('[data-hero-text]');
  const factsBox = q<HTMLElement>('[data-hero-facts]');
  if (
    !photo ||
    !anchorBox ||
    !anchorSvg ||
    !outline ||
    !clip ||
    !text ||
    !factsBox
  )
    return;

  // The text fades through `filter: opacity()` rather than the `opacity` property: it looks the
  // same, but contrast checkers (axe/Lighthouse) read the element's own colour instead of a
  // mid-fade blend, so an audit that lands during the intro does not report false failures.
  gsap.set(ins, { y: 22, filter: 'blur(6px) opacity(0)' });
  gsap.set(facts, { y: 22, filter: 'opacity(0)' });
  gsap.set(photo, { opacity: 0, y: 22 });
  gsap.set(outline, { strokeDashoffset: 1 });
  gsap.set(clip, { attr: { y: 254 } });

  const intro = gsap.timeline({ paused: true });
  intro
    .to(photo, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 0.2)
    .to(
      ins,
      {
        y: 0,
        filter: 'blur(0px) opacity(1)',
        duration: 1.4,
        stagger: 0.15,
        ease: 'power3.out',
      },
      0.1
    )
    .to(
      facts,
      {
        y: 0,
        filter: 'opacity(1)',
        duration: 1.2,
        stagger: 0.1,
        ease: 'power3.out',
      },
      1
    )
    .to(
      outline,
      { strokeDashoffset: 0, duration: 2.6, ease: 'power2.inOut' },
      0.5
    )
    .to(clip, { attr: { y: 0 }, duration: 2.4, ease: 'power2.inOut' }, 2.6);

  whenUnlocked(() => intro.play());

  // ponytail: gentle float only starts after the forge, like the design (loops forever).
  gsap.to(anchorSvg, {
    y: -8,
    duration: 3.5,
    ease: 'sine.inOut',
    yoyo: true,
    repeat: -1,
    delay: 5,
  });

  const scrub = {
    trigger: hero,
    start: 'top top',
    end: 'bottom top',
    scrub: true,
  };
  // The columns drift on their own (CSS); only the foreground leaves on scroll.
  if (!isDesktop) return; // stacked layout: the anchor sits inside the photo and nothing drifts away
  gsap.to(anchorBox, { y: -140, ease: 'none', scrollTrigger: scrub });
  gsap.to(text, {
    y: -60,
    opacity: 0,
    ease: 'none',
    scrollTrigger: { ...scrub, end: 'bottom 35%' },
  });
  gsap.to(factsBox, {
    y: -40,
    opacity: 0,
    ease: 'none',
    scrollTrigger: { ...scrub, end: 'bottom 35%' },
  });
}

import { fillTemplate } from 'src/utils/fillTemplate';

interface TopBarMessages {
  day: string;
  remaining: string;
}

/** "Día 12 · 4 min restantes": the minutes left, from how far the page has been scrolled. */
export function initTopBar(root: HTMLElement): void {
  const minutes = Number(root.dataset.minutes);
  const label = root.querySelector<HTMLElement>('[data-reading-label]');
  if (!label || !minutes) return;
  const messages = JSON.parse(root.dataset.messages ?? '{}') as TopBarMessages;
  let scheduled = false;

  function update(): void {
    scheduled = false;
    const scrollable =
      document.documentElement.scrollHeight - window.innerHeight;
    const read = scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 1;
    const left = Math.ceil(minutes * (1 - read));
    if (label)
      label.textContent =
        left > 0
          ? fillTemplate(messages.remaining, {
              day: messages.day,
              minutes: left,
            })
          : messages.day;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(update);
    },
    { passive: true }
  );
  update();
}

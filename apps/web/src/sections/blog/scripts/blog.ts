export function initBlog(): void {
  const routeState = window as typeof window & {
    __elanclaRouteController?: AbortController;
  };
  routeState.__elanclaRouteController?.abort();
  const controller = new AbortController();
  routeState.__elanclaRouteController = controller;

  initScrollReveal();
  initReadProgress(controller.signal);
  initFilters(controller.signal);
  initNewsletterForms(controller.signal);
  initTocActiveState();
  initTocSmoothScroll(controller.signal);
}

function initScrollReveal(): void {
  const elements = document.querySelectorAll('[data-reveal]');

  if (!('IntersectionObserver' in window)) {
    elements.forEach((element) => {
      element.classList.add('in');
    });
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  );

  elements.forEach((element) => {
    observer.observe(element);
  });
}

function initReadProgress(signal: AbortSignal): void {
  const progress = document.getElementById('readprog');
  const nav = document.getElementById('nav');

  const update = () => {
    if (progress) {
      const root = document.documentElement;
      const max = root.scrollHeight - root.clientHeight;
      const percent = max > 0 ? (root.scrollTop / max) * 100 : 0;
      progress.style.width = `${percent}%`;
    }

    if (nav) {
      if (window.scrollY > 40) {
        nav.style.background =
          'color-mix(in srgb, var(--color-paper) 92%, transparent)';
        nav.style.boxShadow = '0 8px 30px -10px rgba(0,0,0,0.18)';
      } else {
        nav.style.background =
          'color-mix(in srgb, var(--color-paper) 72%, transparent)';
        nav.style.boxShadow = 'none';
      }
    }
  };

  window.addEventListener('scroll', update, { passive: true, signal });
  update();
}

const PAGE_SIZE = 9;

function initFilters(signal: AbortSignal): void {
  const buttons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-blog-filter-button]')
  );
  const cards = Array.from(
    document.querySelectorAll<HTMLElement>(
      '#blogArticleGrid [data-blog-article-card]'
    )
  );
  const more = document.querySelector<HTMLElement>('[data-blog-more]');
  const moreButton = document.querySelector<HTMLButtonElement>(
    '[data-blog-more-button]'
  );

  if (cards.length === 0) return;

  let visible = PAGE_SIZE;

  const apply = () => {
    const active =
      buttons.find((button) => button.dataset.on === 'true')?.dataset.filter ??
      'todos';
    const matching = cards.filter(
      (card) => active === 'todos' || card.dataset.blogFilter === active
    );

    cards.forEach((card) => {
      card.hidden =
        matching.indexOf(card) < 0 || matching.indexOf(card) >= visible;
    });
    if (more) more.hidden = matching.length <= visible;
  };

  buttons.forEach((button) => {
    button.addEventListener(
      'click',
      () => {
        buttons.forEach((candidate) => {
          candidate.dataset.on = candidate === button ? 'true' : 'false';
        });
        visible = PAGE_SIZE;
        apply();
      },
      { signal }
    );
  });

  moreButton?.addEventListener(
    'click',
    () => {
      visible += PAGE_SIZE;
      apply();
    },
    { signal }
  );

  apply();
}

type NewsletterState = 'ok' | 'invalid' | 'limit' | 'error';

const NEWSLETTER_STATUS_BY_HTTP: Record<number, NewsletterState> = {
  202: 'ok',
  400: 'invalid',
  429: 'limit',
};

/** The card posts as JSON and shows the answer in its live region; without JS it is a plain form. */
async function submitNewsletter(
  form: HTMLFormElement
): Promise<NewsletterState> {
  const data = new FormData(form);
  const body = {
    ...Object.fromEntries(data.entries()),
    consent: data.has('consent'),
  };
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return NEWSLETTER_STATUS_BY_HTTP[response.status] ?? 'error';
  } catch {
    return 'error';
  }
}

function initNewsletterForms(signal: AbortSignal): void {
  document
    .querySelectorAll<HTMLFormElement>('[data-newsletter-form]')
    .forEach((form) => {
      const label = form.querySelector<HTMLElement>('[data-newsletter-label]');
      const status = form.querySelector<HTMLElement>(
        '[data-newsletter-status]'
      );
      const button = form.querySelector<HTMLButtonElement>(
        'button[type="submit"]'
      );
      if (!label || !status || !button) return;
      const original = label.textContent ?? '';

      form.addEventListener(
        'submit',
        async (event) => {
          event.preventDefault();
          if (button.disabled) return;
          button.disabled = true;
          label.textContent = form.dataset.sending ?? original;

          const state = await submitNewsletter(form);

          button.disabled = false;
          label.textContent = original;
          const messages: Record<NewsletterState, string | undefined> = {
            ok: form.dataset.statusOk,
            invalid: form.dataset.statusInvalid,
            limit: form.dataset.statusLimit,
            error: form.dataset.statusError,
          };
          status.textContent = messages[state] ?? '';
          status.dataset.state = state === 'ok' ? 'ok' : 'error';
          status.hidden = false;
          if (state === 'ok') form.reset();
        },
        { signal }
      );
    });
}

function initTocActiveState(): void {
  const tocLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')
  );
  const targets = tocLinks
    .map((link) => {
      const targetId = link.dataset.target;
      return targetId ? document.getElementById(targetId) : null;
    })
    .filter((target): target is HTMLElement => Boolean(target));

  if (tocLinks.length === 0 || targets.length === 0) return;

  const setActive = (id: string) => {
    tocLinks.forEach((link) => {
      link.classList.toggle('active', link.dataset.target === id);
    });
  };

  if (!('IntersectionObserver' in window)) {
    setActive(targets[0].id);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { rootMargin: '-30% 0px -60% 0px', threshold: 0 }
  );

  targets.forEach((target) => {
    observer.observe(target);
  });
  setActive(targets[0].id);
}

function initTocSmoothScroll(signal: AbortSignal): void {
  document
    .querySelectorAll<HTMLAnchorElement>('[data-toc-link][href^="#"]')
    .forEach((link) => {
      link.addEventListener(
        'click',
        (event) => {
          const href = link.getAttribute('href');
          if (!href || href.length <= 1) return;

          const target = document.querySelector<HTMLElement>(href);
          if (!target) return;

          event.preventDefault();
          window.history.pushState(null, '', href);
          window.scrollTo({
            top: target.offsetTop - 92,
            behavior: 'smooth',
          });
        },
        { signal }
      );
    });
}

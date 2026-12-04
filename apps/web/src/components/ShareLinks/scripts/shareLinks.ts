// Share bar of posts, sermons and podcasts. Facebook and WhatsApp are plain links; this script only
// copies the link and handles Instagram, which has no web share URL: the phone's share sheet
// (it lists Instagram) when there is one, otherwise the link is copied to paste it there.
const STATUS_RESET_MS = 3000;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard blocked (insecure origin, permissions): the status says it failed.
    return false;
  }
}

function announce(root: HTMLElement, message: string | undefined): void {
  const status = root.querySelector<HTMLElement>('[data-share-status]');
  if (!status || !message) return;
  status.textContent = message;
  window.clearTimeout(Number(status.dataset.timer));
  status.dataset.timer = String(
    window.setTimeout(() => {
      status.textContent = '';
    }, STATUS_RESET_MS)
  );
}

async function shareToInstagram(
  root: HTMLElement,
  url: string,
  title: string
): Promise<void> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      // The visitor closed the sheet: nothing to do.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  const copied = await copyText(url);
  announce(
    root,
    copied ? root.dataset.instagramCopied : root.dataset.copyFailed
  );
}

function bind(root: HTMLElement): void {
  if (root.dataset.bound) return;
  root.dataset.bound = 'true';
  const url = root.dataset.shareUrl ?? window.location.href;
  const title = root.dataset.shareTitle ?? document.title;

  root
    .querySelector('[data-share-copy]')
    ?.addEventListener('click', async () => {
      const copied = await copyText(url);
      announce(root, copied ? root.dataset.copied : root.dataset.copyFailed);
    });
  root
    .querySelector('[data-share-instagram]')
    ?.addEventListener('click', () => {
      void shareToInstagram(root, url, title);
    });
}

export function initShareLinks(): void {
  document.querySelectorAll<HTMLElement>('[data-share-links]').forEach(bind);
}

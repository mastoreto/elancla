import { buildShareImage, type ShareImageContent } from './shareImage';

interface ShareSettings {
  content: ShareImageContent;
  fileName: string;
  text: string;
  url: string;
  video: { href: string; fileName: string };
}

function saveFile(file: File): void {
  const href = URL.createObjectURL(file);
  const link = Object.assign(document.createElement('a'), {
    href,
    download: file.name,
  });
  link.click();
  // Give the download a moment to start before releasing the file.
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

/**
 * Android's WhatsApp takes text beside a file as its caption; on iOS it keeps the text and drops
 * the file. So only Android gets the invitation as the caption.
 */
const CAPTION_KEPT_WITH_FILE = /android/i.test(navigator.userAgent);

/**
 * Shares the file through the phone's share sheet, so WhatsApp takes it as media (a status or a
 * chat), with the invitation and link as its caption where WhatsApp keeps it. The link also goes
 * to the clipboard, to paste it where it does not. Where files cannot be shared, saves the file.
 */
async function shareFile(
  file: Promise<File>,
  settings: ShareSettings
): Promise<void> {
  // Started inside the tap, while the page may still write to the clipboard.
  navigator.clipboard
    ?.writeText(`${settings.text} ${settings.url}`)
    .catch(() => undefined);
  // Offline or a failed download: nothing to share; the next tap tries again.
  const shared = await file.catch(() => null);
  if (!shared) return;
  const caption = `${settings.text} ${settings.url}`;
  const data = CAPTION_KEPT_WITH_FILE
    ? { files: [shared], text: caption }
    : { files: [shared] };
  if (!navigator.canShare?.(data)) {
    saveFile(shared);
    return;
  }
  try {
    await navigator.share(data);
  } catch (error) {
    // Closing the share sheet is not an error worth reporting.
    if (error instanceof DOMException && error.name === 'AbortError') return;
    saveFile(shared);
  }
}

async function fetchVideo(video: ShareSettings['video']): Promise<File> {
  const response = await fetch(video.href);
  if (!response.ok)
    throw new Error(`Story video request failed: ${response.status}`);
  return new File([await response.blob()], video.fileName, {
    type: 'video/mp4',
  });
}

/** Keeps one pending result, and forgets it if it fails so the next tap tries again. */
function once(load: () => Promise<File>): () => Promise<File> {
  let result: Promise<File> | null = null;
  return () => {
    result ??= load();
    result.catch(() => {
      result = null;
    });
    return result;
  };
}

/**
 * "Share image", "Share video" and "Download image". Both files are prepared once the buttons
 * come into view: the share sheet only opens shortly after the tap, and drawing the image or
 * downloading the video (~9 MB) on tap would outlast that window.
 */
export function mountShareInvitation(): void {
  const root = document.querySelector<HTMLElement>('[data-share-invitation]');
  const raw = root?.dataset.settings;
  if (!root || !raw) return;
  const settings = JSON.parse(raw) as ShareSettings;
  const getImage = once(() =>
    buildShareImage(settings.content).then(
      (blob) => new File([blob], settings.fileName, { type: 'image/png' })
    )
  );
  const getVideo = once(() => fetchVideo(settings.video));
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    getImage().catch(() => undefined);
    getVideo().catch(() => undefined);
  }).observe(root);

  root
    .querySelector('[data-share-image]')
    ?.addEventListener('click', () => shareFile(getImage(), settings));
  root
    .querySelector('[data-share-video]')
    ?.addEventListener('click', () => shareFile(getVideo(), settings));
  root
    .querySelector('[data-share-download]')
    ?.addEventListener('click', async () => {
      saveFile(await getImage());
    });
}

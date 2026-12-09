import { buildShareImage, type ShareImageContent } from './shareImage';

interface ShareSettings {
  content: ShareImageContent;
  fileName: string;
  text: string;
  url: string;
}

function saveFile(file: File): void {
  const href = URL.createObjectURL(file);
  const link = Object.assign(document.createElement('a'), {
    href,
    download: file.name,
  });
  link.click();
  // Give the download a moment to start before releasing the image.
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

/** Shares the image through the phone's share sheet; where files cannot be shared, saves it. */
async function shareFile(file: File, settings: ShareSettings): Promise<void> {
  const data = { files: [file], text: `${settings.text} ${settings.url}` };
  if (!navigator.canShare?.(data)) {
    saveFile(file);
    return;
  }
  try {
    await navigator.share(data);
  } catch (error) {
    // Closing the share sheet is not an error worth reporting.
    if (error instanceof DOMException && error.name === 'AbortError') return;
    saveFile(file);
  }
}

/** "Share image" and "Download image": both draw the invitation as a PNG on demand. */
export function mountShareInvitation(): void {
  const root = document.querySelector<HTMLElement>('[data-share-invitation]');
  const raw = root?.dataset.settings;
  if (!root || !raw) return;
  const settings = JSON.parse(raw) as ShareSettings;
  let image: Promise<File> | null = null;
  const getImage = (): Promise<File> => {
    image ??= buildShareImage(settings.content).then(
      (blob) => new File([blob], settings.fileName, { type: 'image/png' })
    );
    return image;
  };

  root
    .querySelector('[data-share-image]')
    ?.addEventListener('click', async () => {
      shareFile(await getImage(), settings);
    });
  root
    .querySelector('[data-share-download]')
    ?.addEventListener('click', async () => {
      saveFile(await getImage());
    });
}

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
  // Give the download a moment to start before releasing the image.
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

/**
 * Shares the files through the phone's share sheet with the link as their text; where files
 * cannot be shared, saves them.
 */
async function shareFiles(
  files: File[],
  settings: ShareSettings
): Promise<void> {
  const data = { files, text: `${settings.text} ${settings.url}` };
  if (!navigator.canShare?.(data)) {
    files.forEach(saveFile);
    return;
  }
  try {
    await navigator.share(data);
  } catch (error) {
    // Closing the share sheet is not an error worth reporting.
    if (error instanceof DOMException && error.name === 'AbortError') return;
    files.forEach(saveFile);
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

/**
 * "Share video and image", "Share image" and "Download image". The image is drawn on demand; the
 * video (~9 MB) is fetched once the buttons come into view, because the share sheet only opens
 * shortly after the tap and a download started on tap would outlast that window.
 */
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
  let video: Promise<File> | null = null;
  const getVideo = (): Promise<File> => {
    video ??= fetchVideo(settings.video);
    video.catch(() => {
      video = null;
    });
    return video;
  };
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    getVideo().catch(() => undefined);
    getImage();
  }).observe(root);

  root
    .querySelector('[data-share-image]')
    ?.addEventListener('click', async () => {
      shareFiles([await getImage()], settings);
    });
  root
    .querySelector('[data-share-all]')
    ?.addEventListener('click', async () => {
      // Without the video (offline, failed download) the image still goes out with the link.
      const videoFile = await getVideo().catch(() => null);
      const imageFile = await getImage();
      shareFiles(videoFile ? [videoFile, imageFile] : [imageFile], settings);
    });
  root
    .querySelector('[data-share-download]')
    ?.addEventListener('click', async () => {
      saveFile(await getImage());
    });
}

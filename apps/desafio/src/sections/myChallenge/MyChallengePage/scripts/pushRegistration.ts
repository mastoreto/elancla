/** The service worker that shows the reminders (`public/sw.js`); it does nothing else. */
const SERVICE_WORKER_URL = '/sw.js';

export function supportsPush(): boolean {
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/** iPhone and iPad only allow push for a site added to the Home Screen and opened from there. */
export function needsHomeScreenInstall(): boolean {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  return ios && !window.matchMedia('(display-mode: standalone)').matches;
}

export async function currentPushSubscription(): Promise<PushSubscription | null> {
  if (!supportsPush()) return null;
  const registration =
    await navigator.serviceWorker.getRegistration(SERVICE_WORKER_URL);
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function subscribeToPush(
  applicationServerKey: Uint8Array<ArrayBuffer>
): Promise<PushSubscription> {
  const registration =
    await navigator.serviceWorker.register(SERVICE_WORKER_URL);
  await navigator.serviceWorker.ready;
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  });
}

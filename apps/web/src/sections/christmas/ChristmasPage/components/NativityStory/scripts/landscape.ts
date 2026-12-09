/** A phone (touch screen) held upright: the story waits for it to be turned. */
const PORTRAIT_PHONE = '(orientation: portrait) and (pointer: coarse)';

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'portrait') => Promise<void>;
};

/** How long entering or leaving full screen may take before the story goes on regardless. */
const FULLSCREEN_TIMEOUT_MS = 800;
/** How long the end waits for the phone to turn upright before leaving full screen. */
const PORTRAIT_TURN_MS = 600;

function withTimeout(promise: Promise<void>, ms: number): Promise<void> {
  return Promise.race([
    promise,
    new Promise<void>((resolve) => setTimeout(resolve, ms)),
  ]);
}

export const portraitPhone = (): MediaQueryList =>
  window.matchMedia(PORTRAIT_PHONE);

/**
 * Full screen on `element`, then lock to landscape. Must run inside a tap. Android honours both;
 * iOS refuses them, and the story pauses while the phone is held upright.
 */
export async function enterLandscape(element: HTMLElement): Promise<void> {
  try {
    await withTimeout(
      element.requestFullscreen?.() ?? Promise.resolve(),
      FULLSCREEN_TIMEOUT_MS
    );
  } catch {
    // Not supported or not allowed: the story still plays in the current orientation.
    return;
  }
  // Not awaited: some browsers only settle the lock once the phone has turned, or never, and the
  // story must not wait for it.
  (screen.orientation as LockableOrientation).lock?.('landscape')?.catch(() => {
    // No lock (iOS): the story pauses whenever the phone is held upright instead.
  });
}

/**
 * Back to the page once the story is over: turn the screen upright for the invitation (only
 * possible while still full screen, on Android), then leave full screen. Afterwards the phone
 * follows how it is held again; iOS never allows forcing it.
 */
export async function leaveFullscreen(): Promise<void> {
  if (!document.fullscreenElement) return;
  // Turn upright while still full screen (the lock only works there), giving the phone a moment
  // to turn but never waiting on a lock that some browsers settle late or never.
  const upright = (screen.orientation as LockableOrientation)
    .lock?.('portrait')
    ?.catch(() => {
      // Orientation lock not available: leaving full screen is enough.
    });
  await withTimeout(upright ?? Promise.resolve(), PORTRAIT_TURN_MS);
  try {
    await withTimeout(document.exitFullscreen(), FULLSCREEN_TIMEOUT_MS);
  } catch {
    // Already left (the visitor pressed back) or the browser is slow: the story hides anyway.
  }
}

/** A phone (touch screen) held upright: the story asks to rotate it before playing. */
const PORTRAIT_PHONE = '(orientation: portrait) and (pointer: coarse)';

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'portrait') => Promise<void>;
};

export const portraitPhone = (): MediaQueryList =>
  window.matchMedia(PORTRAIT_PHONE);

/**
 * Full screen on `element`, then lock to landscape. Must run inside a tap. Android honours both;
 * iOS refuses them, and the visitor rotates by hand (or watches upright).
 */
export async function enterLandscape(element: HTMLElement): Promise<void> {
  try {
    await element.requestFullscreen?.();
    await (screen.orientation as LockableOrientation).lock?.('landscape');
  } catch {
    // Not supported or not allowed: the story still plays in the current orientation.
  }
}

/**
 * Back to the page once the story is over: turn the screen upright for the invitation (only
 * possible while still full screen, on Android), then leave full screen. Afterwards the phone
 * follows how it is held again; iOS never allows forcing it.
 */
export async function leaveFullscreen(): Promise<void> {
  if (!document.fullscreenElement) return;
  try {
    await (screen.orientation as LockableOrientation).lock?.('portrait');
  } catch {
    // Orientation lock not available: leaving full screen is enough.
  }
  try {
    await document.exitFullscreen();
  } catch {
    // Already left (the visitor pressed back): nothing to undo.
  }
}

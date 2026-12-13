/** Which install suggestion fits the visitor's device; `null` when none does (desktop, WebView…). */
export type InstallTarget = 'android' | 'ios-safari' | 'ios-other' | null;

export interface InstallDevice {
  userAgent: string;
  /** iPadOS Safari reports a Mac user agent: touch points tell them apart. */
  maxTouchPoints: number;
}

const ANDROID = /Android/i;
/** Android WebViews (in-app browsers and wrapped apps) mark themselves with `wv`. */
const ANDROID_WEBVIEW = /;\s*wv\)/;
const IOS_DEVICE = /iPhone|iPad|iPod/;
const MAC = /Macintosh/;
/** Other iOS browsers and in-app browsers: none of them can add a site to the Home Screen as Safari does. */
const IOS_OTHER_BROWSER =
  /CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\//;
/** Safari itself carries both tokens; a bare WKWebView carries neither. */
const SAFARI = /Version\/[\d.]+.*Safari\//;

function isIos({ userAgent, maxTouchPoints }: InstallDevice): boolean {
  return (
    IOS_DEVICE.test(userAgent) || (MAC.test(userAgent) && maxTouchPoints > 1)
  );
}

export function installTarget(device: InstallDevice): InstallTarget {
  const { userAgent } = device;
  if (ANDROID.test(userAgent))
    return ANDROID_WEBVIEW.test(userAgent) ? null : 'android';
  if (!isIos(device)) return null;
  if (IOS_OTHER_BROWSER.test(userAgent) || !SAFARI.test(userAgent))
    return 'ios-other';
  return 'ios-safari';
}

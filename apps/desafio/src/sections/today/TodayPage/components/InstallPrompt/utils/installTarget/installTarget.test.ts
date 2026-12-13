import { describe, expect, test } from 'bun:test';
import { installTarget } from './installTarget';

const PHONE = 5;
const DESKTOP = 0;

const USER_AGENTS = {
  androidChrome:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  androidWebView:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36',
  iphoneSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  iphoneChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  iphoneFirefox:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/133.0 Mobile/15E148 Safari/605.1.15',
  iphoneInstagram:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.0',
  ipadDesktopMode:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  windowsChrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

describe('installTarget', () => {
  test('suggests the Play Store app on Android browsers', () => {
    expect(
      installTarget({
        userAgent: USER_AGENTS.androidChrome,
        maxTouchPoints: PHONE,
      })
    ).toBe('android');
  });

  test('stays quiet inside an Android WebView', () => {
    expect(
      installTarget({
        userAgent: USER_AGENTS.androidWebView,
        maxTouchPoints: PHONE,
      })
    ).toBeNull();
  });

  test('tells iPhone Safari to add the site to the Home Screen', () => {
    expect(
      installTarget({
        userAgent: USER_AGENTS.iphoneSafari,
        maxTouchPoints: PHONE,
      })
    ).toBe('ios-safari');
  });

  test('sends other iOS browsers and in-app browsers to Safari first', () => {
    for (const userAgent of [
      USER_AGENTS.iphoneChrome,
      USER_AGENTS.iphoneFirefox,
      USER_AGENTS.iphoneInstagram,
    ]) {
      expect(installTarget({ userAgent, maxTouchPoints: PHONE })).toBe(
        'ios-other'
      );
    }
  });

  test('recognizes an iPad that asks for the desktop site by its touch points', () => {
    expect(
      installTarget({
        userAgent: USER_AGENTS.ipadDesktopMode,
        maxTouchPoints: PHONE,
      })
    ).toBe('ios-safari');
  });

  test('never suggests anything on desktop', () => {
    expect(
      installTarget({
        userAgent: USER_AGENTS.ipadDesktopMode,
        maxTouchPoints: DESKTOP,
      })
    ).toBeNull();
    expect(
      installTarget({
        userAgent: USER_AGENTS.windowsChrome,
        maxTouchPoints: DESKTOP,
      })
    ).toBeNull();
  });
});

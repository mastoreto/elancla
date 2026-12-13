/*
 * "Continue with Google" for the web: Google Identity Services draws its official button and hands
 * back a signed ID token (`credential`). The script is loaded only on the page that shows the
 * button, and only when a client ID is configured.
 */

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const BUTTON_WIDTH_PX = 280;

interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: Record<string, string | number>
  ): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } };
  }
}

let loading: Promise<GoogleAccountsId> | null = null;

function loadIdentityServices(): Promise<GoogleAccountsId> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      const id = window.google?.accounts.id;
      if (id) resolve(id);
      else reject(new Error('Google Identity Services did not load'));
    };
    script.onerror = () => {
      loading = null;
      reject(new Error('Google Identity Services is blocked'));
    };
    document.head.append(script);
  });
  return loading;
}

interface GoogleButtonOptions {
  clientId: string;
  locale: string;
  slot: HTMLElement;
  onCredential: (idToken: string) => void;
}

/** Draws the button in `slot`; resolves `false` when Google cannot be reached (the slot stays hidden). */
export async function renderGoogleButton(
  options: GoogleButtonOptions
): Promise<boolean> {
  try {
    const id = await loadIdentityServices();
    id.initialize({
      client_id: options.clientId,
      callback: ({ credential }) => options.onCredential(credential),
    });
    id.renderButton(options.slot, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'pill',
      locale: options.locale,
      width: BUTTON_WIDTH_PX,
    });
    return true;
  } catch {
    return false;
  }
}

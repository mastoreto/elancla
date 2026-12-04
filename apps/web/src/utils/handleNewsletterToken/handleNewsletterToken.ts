import type { TokenOutcome } from '@ancla/content';
import { defaultLocale, isLocale } from 'src/i18n/config';
import { localizePath } from 'src/i18n/utils';

export type RunTokenAction = (token: string) => Promise<TokenOutcome>;
export type NewsletterTokenKind = 'confirm' | 'unsubscribe';

const HTTP_OK = 200;
const HTTP_BAD_REQUEST = 400;
const HTTP_SEE_OTHER = 303;
const TOKEN_MAX_LENGTH = 256;
const ONE_CLICK_FIELD = 'List-Unsubscribe';
const ONE_CLICK_VALUE = 'One-Click';

/** The page each action lives on (the web puts the default language at the root). */
const PAGE_PATHS: Record<NewsletterTokenKind, string> = {
  confirm: '/newsletter/confirmar',
  unsubscribe: '/newsletter/baja',
};

/** What the page shows after the action: it reads `?estado=`. */
export type TokenState = 'ok' | 'invalido' | 'error';

interface TokenRequest {
  request: Request;
  url: URL;
}

const redirect = (location: string): Response =>
  new Response(null, {
    status: HTTP_SEE_OTHER,
    headers: { Location: location },
  });

function pageUrl(
  kind: NewsletterTokenKind,
  locale: string | null,
  params: Record<string, string>
): string {
  const target = isLocale(locale ?? undefined) ? locale : defaultLocale;
  const query = new URLSearchParams(params).toString();
  return `${localizePath(PAGE_PATHS[kind], target)}${query ? `?${query}` : ''}`;
}

function cleanToken(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const token = value.trim();
  return token && token.length <= TOKEN_MAX_LENGTH ? token : null;
}

/**
 * `POST /api/newsletter/{confirm,unsubscribe}`: what the button of the confirmation and unsubscribe
 * pages posts. The page never acts on a GET (mail scanners open links), so a GET here only sends the
 * person to the page. After the action it redirects to the same page with `?estado=` and without the
 * token. `unsubscribe` also takes the one-click post of a mail client (RFC 8058): the token is in the
 * query and the body is `List-Unsubscribe=One-Click`; that one is answered with a plain 200.
 */
export async function handleNewsletterToken(
  { request, url }: TokenRequest,
  kind: NewsletterTokenKind,
  run: RunTokenAction
): Promise<Response> {
  if (request.method !== 'POST') {
    const token = cleanToken(url.searchParams.get('token'));
    return redirect(pageUrl(kind, null, token ? { token } : {}));
  }

  const form = await request.formData().catch(() => null);
  const isOneClick =
    kind === 'unsubscribe' && form?.get(ONE_CLICK_FIELD) === ONE_CLICK_VALUE;
  const token = cleanToken(form?.get('token') ?? url.searchParams.get('token'));
  if (!token) {
    return isOneClick
      ? new Response(null, { status: HTTP_BAD_REQUEST })
      : redirect(pageUrl(kind, formLocale(form), { estado: 'invalido' }));
  }

  const outcome = await run(token);
  if (isOneClick) {
    return new Response(null, {
      status: outcome === 'failed' ? HTTP_BAD_REQUEST : HTTP_OK,
    });
  }
  const locale = formLocale(form);
  // A failure keeps the token, so the button of the page can try again.
  if (outcome === 'failed') {
    return redirect(pageUrl(kind, locale, { token, estado: 'error' }));
  }
  return redirect(
    pageUrl(kind, locale, { estado: outcome === 'ok' ? 'ok' : 'invalido' })
  );
}

function formLocale(form: FormData | null): string | null {
  const value = form?.get('locale');
  return typeof value === 'string' ? value : null;
}

import type { AstroCookies } from 'astro';
import { defaultLocale, isLocale, type Locale } from 'src/i18n';
import {
  callUpstream,
  GOOGLE_LOCALE_COOKIE,
  GOOGLE_ROUTES_PATH,
  proxyParticipantRequest,
  readParticipantToken,
  readUpstreamConfig,
} from 'src/lib/participantProxy';
import {
  type GoogleExchange,
  googleWebReturn,
  parseGoogleExchange,
  planGoogleCallback,
} from 'src/utils/googleCallback';
import { matchParticipantRoute } from 'src/utils/participantRoute';

/*
 * The return from Google of the server-side "Continue with Google": the API trades what Google
 * sent for a proof of the email, and this site either hands the proof to the app or settles it on
 * the visitor's participant. The code, the state and the proof are secrets: never logged, and the
 * visitor always lands on a page, never on a raw error.
 */

type Env = Readonly<Record<string, string | undefined>>;

export interface GoogleCallbackInput {
  request: Request;
  cookies: AstroCookies;
  clientAddress: string;
}

function redirect(location: string): Response {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      'Cache-Control': 'no-store',
      // The address of this request carries the code: the next page must not learn it.
      'Referrer-Policy': 'no-referrer',
    },
  });
}

/** The language of the page that started the sign-in, forgotten once read. */
function takeReturnLocale(cookies: AstroCookies): Locale {
  const remembered = cookies.get(GOOGLE_LOCALE_COOKIE)?.value;
  cookies.delete(GOOGLE_LOCALE_COOKIE, { path: GOOGLE_ROUTES_PATH });
  return isLocale(remembered) ? remembered : defaultLocale;
}

/** Asks the API where to return and for the proof; `null` on any failure (bad state, off, down). */
async function exchange(
  input: GoogleCallbackInput,
  env: Env
): Promise<GoogleExchange | null> {
  const query = new URL(input.request.url).searchParams;
  const state = query.get('state');
  const config = readUpstreamConfig(env);
  if (!state || !config) return null;
  try {
    const response = await callUpstream(config, {
      method: 'POST',
      path: '/google/exchange',
      clientIp: input.clientAddress,
      // Without a code the person cancelled: the API still says where to return.
      body: JSON.stringify({ state, code: query.get('code') || undefined }),
    });
    if (!response.ok) return null;
    return parseGoogleExchange(await response.json());
  } catch {
    return null;
  }
}

/** Settles the proof on the cookie's participant, exactly as the BFF does for a verified code. */
async function finishOnWeb(
  input: GoogleCallbackInput,
  handoff: string,
  locale: Locale,
  env: Env
): Promise<boolean> {
  const route = matchParticipantRoute('POST', 'google/finish', locale);
  // The sign-in belongs to the participant that started it: without one there is nothing to do.
  if (!route || !readParticipantToken(input.request, input.cookies))
    return false;
  const response = await proxyParticipantRequest(
    { ...input, route, locale, body: JSON.stringify({ handoff }) },
    env
  );
  return response.ok;
}

/** Answers Google's redirect: always another redirect, to the app's link or the settings page. */
export async function handleGoogleCallback(
  input: GoogleCallbackInput,
  env: Env = process.env
): Promise<Response> {
  const locale = takeReturnLocale(input.cookies);
  const plan = planGoogleCallback(await exchange(input, env), locale);
  if (plan.kind === 'redirect') return redirect(plan.location);
  const finished = await finishOnWeb(input, plan.handoff, locale, env);
  return redirect(googleWebReturn(locale, finished ? 'ok' : 'error'));
}

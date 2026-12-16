/*
 * The participant routes the site forwards to the public API (D-63). Anything else is a 404, so
 * the BFF can never be used to reach other API routes with the challenge key.
 */

export type ParticipantAccess =
  /** Site key only. */
  | 'none'
  /** Public, but sends the visitor's participant when there is one (it adds their own place). */
  | 'optional'
  /** Needs the visitor's participant; answers 401 when there is none yet. */
  | 'existing'
  /** Needs the visitor's participant and creates the anonymous one on the first write. */
  | 'create';

export interface ParticipantRoute {
  method: string;
  /** Path below `/public/v1/{churchSlug}/challenge` (or a query string on it). */
  upstreamPath: string;
  access: ParticipantAccess;
  /** The answer carries a device token to keep in the cookie (and strip from the body). */
  issuesToken?: boolean;
  /** Success erases the participant: the cookie goes too. */
  clearsToken?: boolean;
  /** Success remembers the language of the page, to return to it after the trip to Google. */
  keepsReturnLocale?: boolean;
}

interface RouteSpec extends Omit<ParticipantRoute, 'upstreamPath'> {
  pattern: RegExp;
  upstream: (
    match: RegExpMatchArray,
    locale: string,
    options: RouteOptions
  ) => string;
}

export interface RouteOptions {
  /**
   * The caller grades the quiz on the server (`?grading=server`: the site and the app from
   * 0.3.0). Without it a devotional still carries its quiz with the answers, for the app up to
   * 0.2.2, which grades on the device (plan 1.14).
   */
  serverGrading?: boolean;
}

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

const ROUTES: readonly RouteSpec[] = [
  {
    // The active edition and its days: the same public DTO the site's pages render (read only).
    method: 'GET',
    pattern: /^content$/,
    upstream: (_match, locale) => `?locale=${encodeURIComponent(locale)}`,
    access: 'none',
  },
  {
    method: 'GET',
    pattern: /^devotionals\/([a-z0-9]+(?:-[a-z0-9]+)*)$/,
    upstream: (match, locale, options) =>
      `/devotionals/${match[1]}?locale=${encodeURIComponent(locale)}${options.serverGrading ? '&grading=server' : ''}`,
    access: 'none',
  },
  {
    method: 'GET',
    pattern: /^me$/,
    upstream: () => '/participants/me',
    access: 'existing',
  },
  {
    method: 'PATCH',
    pattern: /^me$/,
    upstream: () => '/participants/me',
    access: 'create',
  },
  {
    method: 'DELETE',
    pattern: /^me$/,
    upstream: () => '/participants/me',
    access: 'existing',
    clearsToken: true,
  },
  {
    method: 'GET',
    pattern: /^progress$/,
    upstream: () => '/participants/progress',
    access: 'existing',
  },
  {
    method: 'PUT',
    pattern: /^progress\/(\d{1,3})$/,
    upstream: (match) => `/participants/progress/${match[1]}`,
    access: 'create',
  },
  {
    // The quiz of a day, graded on the server (plan 1.14): its state, then start, leave, submit.
    method: 'GET',
    pattern: /^quiz\/(\d{1,3})$/,
    upstream: (match) => `/participants/quiz/${match[1]}`,
    access: 'existing',
  },
  {
    method: 'POST',
    pattern: /^quiz\/(\d{1,3})\/start$/,
    upstream: (match) => `/participants/quiz/${match[1]}/start`,
    access: 'create',
  },
  {
    method: 'POST',
    pattern: new RegExp(`^quiz/(${UUID})/leave$`),
    upstream: (match) => `/participants/quiz/${match[1]}/leave`,
    access: 'existing',
  },
  {
    method: 'POST',
    pattern: new RegExp(`^quiz/(${UUID})/submit$`),
    upstream: (match) => `/participants/quiz/${match[1]}/submit`,
    access: 'existing',
  },
  {
    method: 'PATCH',
    pattern: /^preferences$/,
    upstream: () => '/participants/preferences',
    access: 'create',
  },
  {
    // `ranking` is the total of the edition, `ranking/2` the second week.
    method: 'GET',
    pattern: /^ranking(?:\/(\d{1,2}))?$/,
    upstream: (match) => (match[1] ? `/ranking?week=${match[1]}` : '/ranking'),
    access: 'optional',
  },
  {
    method: 'POST',
    pattern: /^email-code$/,
    upstream: () => '/participants/email-code',
    access: 'create',
  },
  {
    method: 'POST',
    pattern: /^email-code\/verify$/,
    upstream: () => '/participants/email-code/verify',
    access: 'create',
    issuesToken: true,
  },
  {
    // "Continue with Google" runs on the API (no Google SDK here): the Google page to open. The
    // site's own button and the Android app both start here.
    method: 'POST',
    pattern: /^google\/start$/,
    upstream: () => '/participants/google/start',
    access: 'create',
    keepsReturnLocale: true,
  },
  {
    // The proof that came back from Google, settled on this participant: the same session answer
    // as the code. The app calls it; for the web the callback endpoint does.
    method: 'POST',
    pattern: /^google\/finish$/,
    upstream: () => '/participants/google/finish',
    access: 'create',
    issuesToken: true,
  },
  {
    method: 'GET',
    pattern: /^push-public-key$/,
    upstream: () => '/push-public-key',
    access: 'none',
  },
  {
    method: 'PUT',
    pattern: /^push-subscription$/,
    upstream: () => '/participants/push-subscription',
    access: 'create',
  },
  {
    // The reminders and the release notice (up to three, each with its own hour and switch).
    method: 'GET',
    pattern: /^reminders$/,
    upstream: () => '/participants/reminders',
    access: 'existing',
  },
  {
    method: 'PUT',
    pattern: /^reminders$/,
    upstream: () => '/participants/reminders',
    access: 'create',
  },
  {
    method: 'DELETE',
    pattern: /^push-subscription$/,
    upstream: () => '/participants/push-subscription',
    access: 'existing',
  },
];

/** The route for a method and a path below `/api/challenge/`, or `null` when it is not allowed. */
export function matchParticipantRoute(
  method: string,
  path: string,
  locale = 'es',
  options: RouteOptions = {}
): ParticipantRoute | null {
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = path.match(route.pattern);
    if (!match) continue;
    const { pattern: _pattern, upstream, ...rest } = route;
    return { ...rest, upstreamPath: upstream(match, locale, options) };
  }
  return null;
}

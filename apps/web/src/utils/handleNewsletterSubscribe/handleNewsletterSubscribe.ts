import type { SubscribeNewsletterBody, SubscribeOutcome } from '@ancla/content';
import { locales } from 'src/i18n/config';
import { z } from 'zod';

export type SubscribeNewsletter = (
  body: SubscribeNewsletterBody
) => Promise<SubscribeOutcome>;

interface SubscribeRequest {
  request: Request;
  /** The address of the reader as the server sees it (`Astro.clientAddress`). */
  clientAddress: string;
}

// Same bounds as the contract's `subscribeNewsletterBody`, so a hostile body stops here.
const EMAIL_MAX_LENGTH = 254;
const NAME_MAX_LENGTH = 80;
const SOURCE_MAX_LENGTH = 120;
const CONSENT_VERSION_MAX_LENGTH = 40;
const USER_AGENT_MAX_LENGTH = 512;

const HTTP_SEE_OTHER = 303;
const HTTP_ACCEPTED = 202;
const HTTP_BAD_REQUEST = 400;
const HTTP_CONFLICT = 409;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_BAD_GATEWAY = 502;

/** Checkbox value: `on` from a plain form, `true` from the script. */
const CONSENT_VALUES: readonly unknown[] = ['on', 'true', true];

const subscribeFields = z.object({
  email: z.string().trim().max(EMAIL_MAX_LENGTH).pipe(z.email()),
  // An empty optional input arrives as '' and means "no name".
  name: z
    .string()
    .trim()
    .max(NAME_MAX_LENGTH)
    .transform((name) => name || undefined)
    .optional(),
  locale: z.enum(locales),
  consentVersion: z.string().trim().min(1).max(CONSENT_VERSION_MAX_LENGTH),
  // The page route can be longer than the contract allows: the start of it is what identifies it.
  source: z
    .string()
    .trim()
    .min(1)
    .transform((source) => source.slice(0, SOURCE_MAX_LENGTH)),
  consent: z.custom<string | boolean>((value) =>
    CONSENT_VALUES.includes(value)
  ),
});

/** What the person sees after a submit; the card reads it from `?suscripcion=`. */
export type SubscribeState = 'ok' | 'invalido' | 'limite' | 'error';

type Fields = Record<string, unknown>;

const isJson = (request: Request): boolean =>
  (request.headers.get('content-type') ?? '').includes('application/json');

async function readFields(request: Request): Promise<Fields | null> {
  if (isJson(request)) {
    const body: unknown = await request.json().catch(() => null);
    return body && typeof body === 'object' ? (body as Fields) : null;
  }
  const form = await request.formData().catch(() => null);
  return form ? Object.fromEntries(form.entries()) : null;
}

/** Only a path of this site: anything else (`//host`, `https://…`) would be an open redirect. */
function safeReturnPath(source: unknown): string {
  const fallback = '/blog';
  if (typeof source !== 'string') return fallback;
  const isLocalPath = source.startsWith('/') && !source.startsWith('//');
  return isLocalPath && !/[\\\s?#]/.test(source) ? source : fallback;
}

function respond(
  { request }: SubscribeRequest,
  fields: Fields | null,
  state: SubscribeState,
  status: number
): Response {
  if (isJson(request)) {
    return Response.json(
      state === 'ok' ? { accepted: true } : { error: state },
      { status }
    );
  }
  const location = `${safeReturnPath(fields?.source)}?suscripcion=${state}#newsletter`;
  return new Response(null, {
    status: HTTP_SEE_OTHER,
    headers: { Location: location },
  });
}

/**
 * `POST /api/newsletter`: the sign-up of the newsletter card. The reader address and user agent
 * come from the request (never from the body: the form cannot choose who it counts as, and the
 * API rate limits by that address). A filled honeypot (`website`) is a bot: it gets the success
 * answer and the API is never called. Consent is required here as well as in the page.
 *
 * Answers JSON for the script (202 / 400 / 409 / 429 / 502) and a 303 back to the page for a
 * plain form post, so the card also works without JavaScript.
 */
export async function handleNewsletterSubscribe(
  input: SubscribeRequest,
  subscribe: SubscribeNewsletter
): Promise<Response> {
  const fields = await readFields(input.request);
  if (!fields) return respond(input, fields, 'invalido', HTTP_BAD_REQUEST);

  const honeypot = fields.website;
  if (typeof honeypot === 'string' && honeypot.trim() !== '') {
    return respond(input, fields, 'ok', HTTP_ACCEPTED);
  }

  const parsed = subscribeFields.safeParse(fields);
  if (!parsed.success) {
    return respond(input, fields, 'invalido', HTTP_BAD_REQUEST);
  }

  const { consent: _consent, ...data } = parsed.data;
  const outcome = await subscribe({
    ...data,
    ip: input.clientAddress,
    userAgent: (input.request.headers.get('user-agent') ?? '').slice(
      0,
      USER_AGENT_MAX_LENGTH
    ),
  });
  const answers: Record<SubscribeOutcome, [SubscribeState, number]> = {
    accepted: ['ok', HTTP_ACCEPTED],
    rateLimited: ['limite', HTTP_TOO_MANY_REQUESTS],
    unavailable: ['error', HTTP_CONFLICT],
    failed: ['error', HTTP_BAD_GATEWAY],
  };
  const [state, status] = answers[outcome];
  return respond(input, fields, state, status);
}

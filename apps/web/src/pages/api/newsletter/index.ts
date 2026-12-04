import { subscribeNewsletter } from '@ancla/content';
import type { APIRoute } from 'astro';
import { handleNewsletterSubscribe } from 'src/utils/handleNewsletterSubscribe';

// Sign-up of the newsletter card (same origin): validates, checks the honeypot and forwards to the
// content API with the reader's real address; see `handleNewsletterSubscribe`. Every call is an
// event, so it is never cached.
export const POST: APIRoute = async ({ request, clientAddress }) => {
  const response = await handleNewsletterSubscribe(
    { request, clientAddress },
    subscribeNewsletter
  );
  response.headers.set('Cache-Control', 'no-store');
  return response;
};

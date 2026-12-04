import { unsubscribeNewsletter } from '@ancla/content';
import type { APIRoute } from 'astro';
import { handleNewsletterToken } from 'src/utils/handleNewsletterToken';

// Button of `/newsletter/baja` and the `List-Unsubscribe` one-click endpoint of every email
// (RFC 8058); see `handleNewsletterToken`. A GET never unsubscribes.
const handle: APIRoute = async ({ request, url }) => {
  const response = await handleNewsletterToken(
    { request, url },
    'unsubscribe',
    unsubscribeNewsletter
  );
  response.headers.set('Cache-Control', 'no-store');
  return response;
};

export const GET = handle;
export const POST = handle;

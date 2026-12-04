import { confirmNewsletter } from '@ancla/content';
import type { APIRoute } from 'astro';
import { handleNewsletterToken } from 'src/utils/handleNewsletterToken';

// Button of `/newsletter/confirmar`; see `handleNewsletterToken`. A GET never confirms.
const handle: APIRoute = async ({ request, url }) => {
  const response = await handleNewsletterToken(
    { request, url },
    'confirm',
    confirmNewsletter
  );
  response.headers.set('Cache-Control', 'no-store');
  return response;
};

export const GET = handle;
export const POST = handle;

import type { APIRoute } from 'astro';
import { handleGoogleCallback } from 'src/lib/googleCallback';

// Where Google sends the browser back (the path is fixed by the API's redirect URI).
export const GET: APIRoute = ({ request, cookies, clientAddress }) =>
  handleGoogleCallback({ request, cookies, clientAddress });

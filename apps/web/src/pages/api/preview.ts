import { grantPreview } from '@ancla/content';
import type { APIRoute } from 'astro';
import { handlePreviewAccess } from 'src/utils/handlePreviewAccess';
import { PREVIEW_COOKIE } from 'src/utils/maintenancePreview';

const PREVIEW_COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const HTTP_SEE_OTHER = 303;

// The key form of the maintenance screen (same origin). The cookie only holds the API's token:
// changing the key in the CRM revokes it. Never cached: every call is an attempt.
export const POST: APIRoute = async ({
  request,
  clientAddress,
  cookies,
  url,
}) => {
  const { location, token } = await handlePreviewAccess(
    { request, clientAddress },
    grantPreview
  );
  if (token) {
    cookies.set(PREVIEW_COOKIE, token, {
      httpOnly: true,
      secure: url.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: PREVIEW_COOKIE_MAX_AGE_SECONDS,
    });
  }
  return new Response(null, {
    status: HTTP_SEE_OTHER,
    headers: { Location: location, 'Cache-Control': 'no-store' },
  });
};

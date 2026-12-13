import type { APIRoute } from 'astro';
import { isLocale } from 'src/i18n';
import { proxyParticipantRequest } from 'src/lib/participantProxy';
import { matchParticipantRoute } from 'src/utils/participantRoute';

// The participant calls of the site's scripts (D-63): `?locale=` sets the language of a new
// participant. Personal data: never cached.
export const ALL: APIRoute = async ({
  request,
  params,
  cookies,
  clientAddress,
  url,
}) => {
  const requested = url.searchParams.get('locale') ?? undefined;
  const locale = isLocale(requested) ? requested : 'es';
  const route = matchParticipantRoute(
    request.method,
    params.path ?? '',
    locale,
    { serverGrading: url.searchParams.get('grading') === 'server' }
  );
  const response = route
    ? await proxyParticipantRequest({
        request,
        route,
        cookies,
        clientAddress,
        locale,
      })
    : new Response(null, { status: 404 });
  response.headers.set('Cache-Control', 'no-store');
  return response;
};

import { defineMiddleware } from 'astro:middleware';
import { isProductionRequest } from '@ancla/utils';

// Only the real site is indexed: any other deployment (staging, previews, local) answers noindex.
export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  const siteUrl = (context.site ?? context.url).origin;
  if (!isProductionRequest({ requestUrl: context.url, siteUrl })) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
});

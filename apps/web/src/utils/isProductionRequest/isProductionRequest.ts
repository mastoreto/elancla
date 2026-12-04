type DeploymentEnv = Record<string, string | undefined>;

interface ProductionRequestInput {
  /** URL of the request being served. */
  requestUrl: URL;
  /** Canonical site URL (site settings), e.g. `https://church.example`. */
  siteUrl: string;
  env?: DeploymentEnv;
}

const bareHost = (host: string): string =>
  host.toLowerCase().replace(/^www\./, '');

/**
 * Only the real site is indexed and measured: the Vercel production deployment **served on the
 * canonical domain**. Vercel's `VERCEL_ENV` alone is not enough: a second project that publishes
 * `develop` as its own production (the test site) also reports `production`. Staging, previews,
 * `*.vercel.app` URLs and local runs never send analytics nor compete in search results.
 */
export function isProductionRequest({
  requestUrl,
  siteUrl,
  env = process.env,
}: ProductionRequestInput): boolean {
  if (env.VERCEL_ENV !== 'production') return false;
  return bareHost(requestUrl.hostname) === bareHost(new URL(siteUrl).hostname);
}

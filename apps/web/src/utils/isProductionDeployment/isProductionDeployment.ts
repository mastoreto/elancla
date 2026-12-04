type DeploymentEnv = Record<string, string | undefined>;

/**
 * Only the production deployment on Vercel (`main`) is indexable and measured. Previews, the
 * staging site (`develop`) and local runs are not: they must not compete with the real site in
 * search results nor send visits to analytics.
 */
export function isProductionDeployment(
  env: DeploymentEnv = process.env
): boolean {
  return env.VERCEL_ENV === 'production';
}

import path from "node:path";
import type { APIRequestContext } from "@playwright/test";
import { config as loadEnv } from "dotenv";

const TEST_ENV_FILE = path.resolve(__dirname, "../../../../.env.test");
const CHURCH_SLUG = "el-ancla";

/** Reads one value of `.env.test`, the file Playwright's servers start with. */
function testEnvValue(name: string): string {
  const value = loadEnv({ path: TEST_ENV_FILE, processEnv: {} }).parsed?.[name];
  if (!value) throw new Error(`${name} is missing in .env.test`);
  return value;
}

/** GET on the public API of the church, with the site key seeded from `.env.test`. */
export function getPublic(request: APIRequestContext, route: string) {
  return request.get(`/api/public/v1/${CHURCH_SLUG}${route}`, {
    headers: { Authorization: `Bearer ${testEnvValue("SITE_API_KEY")}` },
  });
}

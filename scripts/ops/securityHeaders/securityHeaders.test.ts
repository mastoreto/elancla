import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { buildSecurityHeaders } from "../../../apps/crm/lib/security/buildSecurityHeaders";
import {
  CRM_FRAME_ANCESTORS,
  CSP_HEADER,
  DENIED_FEATURES,
  HSTS_HEADER,
  ONE_YEAR_IN_SECONDS,
  PERMISSIONS_POLICY_HEADER,
  REQUIRED_HEADERS,
  ROBOTS_HEADER,
  WEB_FRAME_ANCESTORS,
} from "./expectedHeaders";
import { readHeaderMap, readHstsMaxAge } from "./readHeaderMap";

// Static on purpose: the local Node server does not send the headers of vercel.json, so this
// reads the configuration the deployments are built from. After launch the runbook adds a curl -I.
const REPO_ROOT = resolve(import.meta.dir, "../../..");
const readRepoFile = (path: string): Promise<string> =>
  Bun.file(resolve(REPO_ROOT, path)).text();

const NONCE = "test-nonce";
const MEDIA_ORIGIN = "https://media.example.test";
const UPLOAD_ORIGIN = "https://upload.example.test";

function expectBaselineHeaders(headers: Map<string, string>): void {
  for (const { name, value } of Object.values(REQUIRED_HEADERS)) {
    expect(headers.get(name.toLowerCase())).toBe(value);
  }
  expect(
    readHstsMaxAge(headers.get(HSTS_HEADER.toLowerCase())),
  ).toBeGreaterThanOrEqual(ONE_YEAR_IN_SECONDS);
  const permissions =
    headers.get(PERMISSIONS_POLICY_HEADER.toLowerCase()) ?? "";
  for (const feature of DENIED_FEATURES)
    expect(permissions).toContain(`${feature}=()`);
  const csp = headers.get(CSP_HEADER.toLowerCase()) ?? "";
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'self'");
}

describe("web headers (apps/web/vercel.json)", async () => {
  const headers = readHeaderMap(
    JSON.parse(await readRepoFile("apps/web/vercel.json")),
  );

  test("sends the baseline headers of security.md section 4", () => {
    expectBaselineHeaders(headers);
  });

  test("HSTS preloads and covers subdomains", () => {
    const hsts = headers.get(HSTS_HEADER.toLowerCase()) ?? "";
    expect(hsts).toContain("includeSubDomains");
    expect(hsts).toContain("preload");
  });

  test("the CSP only lets the site frame itself", () => {
    expect(headers.get(CSP_HEADER.toLowerCase())).toContain(
      WEB_FRAME_ANCESTORS,
    );
  });

  test("the public site is indexable", () => {
    expect(headers.has(ROBOTS_HEADER.toLowerCase())).toBe(false);
  });
});

describe("CRM headers (what proxy.ts builds)", () => {
  const crmHeaders = (
    pathname: string,
    isDevelopment = false,
  ): Map<string, string> =>
    new Map(
      Object.entries(
        buildSecurityHeaders({
          nonce: NONCE,
          pathname,
          isDevelopment,
          mediaOrigin: MEDIA_ORIGIN,
          uploadOrigin: UPLOAD_ORIGIN,
        }),
      ).map(([name, value]) => [name.toLowerCase(), value]),
    );

  test("sends the baseline headers of security.md section 4", () => {
    expectBaselineHeaders(crmHeaders("/"));
  });

  test("the whole CRM is noindex", () => {
    expect(crmHeaders("/").get(ROBOTS_HEADER.toLowerCase())).toBe("noindex");
  });

  test("the CSP forbids framing and uses a nonce instead of unsafe-inline scripts", () => {
    const csp = crmHeaders("/").get(CSP_HEADER.toLowerCase()) ?? "";
    expect(csp).toContain(CRM_FRAME_ANCESTORS);
    expect(csp).toContain(`'nonce-${NONCE}'`);
    const scriptSources = csp
      .split("; ")
      .find((directive) => directive.startsWith("script-src"));
    expect(scriptSources).not.toContain("'unsafe-inline'");
  });

  test("the CSP opens only the upload and media origins from the environment", () => {
    const csp = crmHeaders("/").get(CSP_HEADER.toLowerCase()) ?? "";
    expect(csp).toContain(`connect-src 'self' ${UPLOAD_ORIGIN}`);
    expect(csp).toContain(MEDIA_ORIGIN);
  });

  test("geolocation is only allowed under /informe", () => {
    const allowed = crmHeaders("/informe").get(
      PERMISSIONS_POLICY_HEADER.toLowerCase(),
    );
    const denied = crmHeaders("/").get(PERMISSIONS_POLICY_HEADER.toLowerCase());
    expect(allowed).toContain("geolocation=(self)");
    expect(denied).toContain("geolocation=()");
  });

  test("production forces HTTPS for subresources", () => {
    expect(crmHeaders("/").get(CSP_HEADER.toLowerCase())).toContain(
      "upgrade-insecure-requests",
    );
  });
});

describe("CRM wiring", () => {
  test("proxy.ts delegates to createProxy and runs on pages, not on static assets", async () => {
    const proxy = await readRepoFile("apps/crm/proxy.ts");
    expect(proxy).toContain("createProxy(");
    expect(proxy).toContain("_next/static");
  });

  test("createProxy sets every security header on the response it returns", async () => {
    const createProxy = await readRepoFile(
      "apps/crm/lib/proxy/createProxy/createProxy.ts",
    );
    expect(createProxy).toContain("buildSecurityHeaders(");
    expect(createProxy).toMatch(/response\.headers\.set\(name, value\)/);
  });

  test("nothing else overrides the headers: no headers() in next.config and none in crm vercel.json", async () => {
    const nextConfig = await readRepoFile("apps/crm/next.config.mjs");
    expect(nextConfig).not.toMatch(/\bheaders\s*\(/);
    const vercel = JSON.parse(await readRepoFile("apps/crm/vercel.json")) as {
      headers?: unknown;
    };
    expect(vercel.headers).toBeUndefined();
  });
});

describe("readHstsMaxAge", () => {
  test("reads max-age and treats a missing header as zero", () => {
    expect(readHstsMaxAge("max-age=63072000; includeSubDomains; preload")).toBe(
      63_072_000,
    );
    expect(readHstsMaxAge(undefined)).toBe(0);
    expect(readHstsMaxAge("includeSubDomains")).toBe(0);
  });
});

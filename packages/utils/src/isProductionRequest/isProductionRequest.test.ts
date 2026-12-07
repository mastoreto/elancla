import { describe, expect, test } from "bun:test";
import { isProductionRequest } from "./isProductionRequest";

const SITE = "https://church.example";
const production = { VERCEL_ENV: "production" };
const at = (url: string) => new URL(url);

describe("isProductionRequest", () => {
  test("the production deployment on the canonical domain, with or without www", () => {
    expect(
      isProductionRequest({
        requestUrl: at("https://church.example/"),
        siteUrl: SITE,
        env: production,
      }),
    ).toBe(true);
    expect(
      isProductionRequest({
        requestUrl: at("https://www.church.example/blog"),
        siteUrl: SITE,
        env: production,
      }),
    ).toBe(true);
  });

  test("a test site that Vercel also calls production, on another domain, is not", () => {
    expect(
      isProductionRequest({
        requestUrl: at("https://testing-church.vercel.app/"),
        siteUrl: SITE,
        env: production,
      }),
    ).toBe(false);
  });

  test("previews, development and local runs are not, even on the canonical domain", () => {
    for (const env of [
      { VERCEL_ENV: "preview" },
      { VERCEL_ENV: "development" },
      {},
    ]) {
      expect(
        isProductionRequest({
          requestUrl: at("https://church.example/"),
          siteUrl: SITE,
          env,
        }),
      ).toBe(false);
    }
  });
});

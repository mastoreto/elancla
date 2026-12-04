import { describe, expect, test } from "bun:test";
import { publicSiteUrlError } from "./publicSiteUrlError";

describe("publicSiteUrlError", () => {
  test("a blank value means none and is valid", () => {
    expect(publicSiteUrlError("")).toBeUndefined();
    expect(publicSiteUrlError("   ")).toBeUndefined();
  });

  test("accepts a bare origin, ignoring surrounding spaces", () => {
    expect(publicSiteUrlError("https://elancla.org")).toBeUndefined();
    expect(publicSiteUrlError(" https://elancla.org ")).toBeUndefined();
    expect(publicSiteUrlError("http://localhost:4321")).toBeUndefined();
  });

  test("rejects paths, trailing slashes and non-URLs", () => {
    expect(publicSiteUrlError("https://elancla.org/blog")).toBeDefined();
    expect(publicSiteUrlError("https://elancla.org/")).toBeDefined();
    expect(publicSiteUrlError("elancla.org")).toBeDefined();
    expect(publicSiteUrlError("ftp://elancla.org")).toBeDefined();
  });
});

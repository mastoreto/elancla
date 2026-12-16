import { describe, expect, test } from "bun:test";
import { readFairPlayMessages, resolveFairPlayNotice } from "./fairPlayNotice";

describe("resolveFairPlayNotice", () => {
  test("without a church the default notice is shown", () => {
    expect(resolveFairPlayNotice(null, "es", "es")).toEqual({
      enabled: true,
      message: null,
    });
  });

  test("uses the church's text in the participant's language, then the default language", () => {
    const church = {
      fairPlayEnabled: true,
      fairPlayMessages: { es: "Sin trampas", en: "No cheating" },
    };
    expect(resolveFairPlayNotice(church, "en", "es").message).toBe(
      "No cheating",
    );
    expect(resolveFairPlayNotice(church, "pt", "es").message).toBe(
      "Sin trampas",
    );
    expect(resolveFairPlayNotice(church, "pt", "pt").message).toBeNull();
  });

  test("a disabled notice is reported as such", () => {
    const church = { fairPlayEnabled: false, fairPlayMessages: null };
    expect(resolveFairPlayNotice(church, "es", "es")).toEqual({
      enabled: false,
      message: null,
    });
  });

  test("ignores blank or malformed texts", () => {
    expect(readFairPlayMessages({ es: "  ", en: 3, pt: "Oi" })).toEqual({
      pt: "Oi",
    });
    expect(readFairPlayMessages([1, 2])).toEqual({});
    expect(readFairPlayMessages(null)).toEqual({});
  });
});

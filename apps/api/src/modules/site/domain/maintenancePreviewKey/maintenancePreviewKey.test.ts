import { describe, expect, it } from "bun:test";
import {
  hashMaintenancePreviewKey,
  isMaintenancePreviewToken,
  maintenancePreviewTokenOf,
  verifyMaintenancePreviewKey,
} from "./maintenancePreviewKey";

describe("maintenance preview key", () => {
  const stored = hashMaintenancePreviewKey("vista-previa-2026");

  it("accepts the key it was made from and nothing else", () => {
    expect(verifyMaintenancePreviewKey("vista-previa-2026", stored)).toBe(true);
    expect(verifyMaintenancePreviewKey("vista-previa-2025", stored)).toBe(
      false,
    );
    expect(verifyMaintenancePreviewKey("x", "not-a-hash")).toBe(false);
  });

  it("salts every hash", () => {
    expect(hashMaintenancePreviewKey("vista-previa-2026")).not.toBe(stored);
  });

  it("issues a token that a new key revokes", () => {
    const token = maintenancePreviewTokenOf(stored);
    expect(isMaintenancePreviewToken(token, stored)).toBe(true);
    const replaced = hashMaintenancePreviewKey("vista-previa-2026");
    expect(isMaintenancePreviewToken(token, replaced)).toBe(false);
    expect(isMaintenancePreviewToken("abc", stored)).toBe(false);
  });
});

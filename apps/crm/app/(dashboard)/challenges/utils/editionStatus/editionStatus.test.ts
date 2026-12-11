import { describe, expect, test } from "bun:test";
import { describeEditionRelease, EDITION_STATUS_PILL, formatReleaseHour } from "./editionStatus";

describe("edition status", () => {
  test("names every status in Spanish", () => {
    expect(EDITION_STATUS_PILL.live.label).toBe("Activa");
    expect(EDITION_STATUS_PILL.paused.label).toBe("Pausada");
    expect(EDITION_STATUS_PILL.draft.label).toBe("Borrador");
    expect(EDITION_STATUS_PILL.finished.label).toBe("Finalizada");
  });

  test("describes how the days go out", () => {
    expect(describeEditionRelease({ releaseMode: "DAILY", releaseHour: 6 })).toBe(
      "Día a día · 06:00",
    );
    expect(describeEditionRelease({ releaseMode: "ALL_AT_START", releaseHour: 18 })).toBe(
      "Todos al inicio · 18:00",
    );
  });

  test("pads the hour", () => {
    expect(formatReleaseHour(0)).toBe("00:00");
  });
});

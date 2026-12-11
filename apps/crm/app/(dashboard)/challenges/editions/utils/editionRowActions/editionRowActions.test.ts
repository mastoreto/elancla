import { describe, expect, test } from "bun:test";
import { editionRowActions } from "./editionRowActions";

const FULL = { canEdit: true, canPublish: true, canDelete: true };

describe("editionRowActions", () => {
  test("a live edition can be paused, and deleted only when it has no content", () => {
    expect(editionRowActions({ status: "live", devotionalCount: 3 }, FULL)).toEqual([
      "view",
      "edit",
      "pause",
      "extend",
    ]);
    expect(editionRowActions({ status: "live", devotionalCount: 0 }, FULL)).toContain("delete");
  });

  test("a paused edition is resumed; the others are activated", () => {
    expect(editionRowActions({ status: "paused", devotionalCount: 1 }, FULL)).toContain("resume");
    expect(editionRowActions({ status: "draft", devotionalCount: 1 }, FULL)).toContain("activate");
    expect(editionRowActions({ status: "finished", devotionalCount: 1 }, FULL)).toContain(
      "activate",
    );
  });

  test("without permissions only viewing is left", () => {
    const none = { canEdit: false, canPublish: false, canDelete: false };
    expect(editionRowActions({ status: "draft", devotionalCount: 0 }, none)).toEqual(["view"]);
  });
});

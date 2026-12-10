import { describe, expect, test } from "bun:test";
import { upsertPersonProfileBody } from "@ancla/contracts";
import { toNewAuthorBody } from "./toNewAuthorBody";

const BASE = { context: "blog-author", defaultLocale: "es" } as const;

describe("toNewAuthorBody", () => {
  test("an author without a title is valid: only the name is required", () => {
    const body = toNewAuthorBody({ ...BASE, name: " Ana ", title: "  " });
    expect(body.name).toBe("Ana");
    expect(body.roles).toEqual([
      { context: "blog-author", visible: true, order: 0, translations: {} },
    ]);
    expect(upsertPersonProfileBody.safeParse(body).success).toBe(true);
  });

  test("a title goes in the default language", () => {
    const body = toNewAuthorBody({ ...BASE, name: "Ana", title: " Maestra " });
    expect(body.roles[0]?.translations).toEqual({ es: { title: "Maestra", stats: [] } });
    expect(upsertPersonProfileBody.safeParse(body).success).toBe(true);
  });

  test("keeps the requested author role", () => {
    const body = toNewAuthorBody({ ...BASE, context: "devotional-author", name: "Ana", title: "" });
    expect(body.roles[0]?.context).toBe("devotional-author");
  });
});

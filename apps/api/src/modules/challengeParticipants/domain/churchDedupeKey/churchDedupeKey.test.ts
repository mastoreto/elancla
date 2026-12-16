import { describe, expect, test } from "bun:test";
import { buildChurchDedupeKey, normalizeChurchText } from "./churchDedupeKey";

describe("normalizeChurchText", () => {
  test("drops accents, case and punctuation", () => {
    expect(normalizeChurchText("  Av. 18 de Julio, Nº 1234 ")).toBe(
      "avenida 18 de julio n 1234",
    );
    expect(normalizeChurchText("Montevídeo")).toBe("montevideo");
  });

  test("writes the common abbreviations out", () => {
    expect(normalizeChurchText("Gral. Flores esq. Av. Italia")).toBe(
      "general flores esquina avenida italia",
    );
  });
});

describe("buildChurchDedupeKey", () => {
  test("is the same for spellings of one address", () => {
    const a = buildChurchDedupeKey({
      country: "UY",
      city: "Montevideo",
      address: "Av. 8 de Octubre 2345",
    });
    const b = buildChurchDedupeKey({
      country: "uy",
      city: "MONTEVIDÉO",
      address: "avenida 8 de octubre, 2345",
    });
    expect(a).toBe(b);
  });

  test("differs by city, country or address", () => {
    const base = { country: "UY", city: "Salto", address: "Artigas 100" };
    const key = buildChurchDedupeKey(base);
    expect(buildChurchDedupeKey({ ...base, city: "Paysandú" })).not.toBe(key);
    expect(buildChurchDedupeKey({ ...base, country: "AR" })).not.toBe(key);
    expect(buildChurchDedupeKey({ ...base, address: "Artigas 101" })).not.toBe(
      key,
    );
  });
});

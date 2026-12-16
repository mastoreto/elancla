/** Common abbreviations of an address, written out so "Av. 18 de Julio" and "Avenida 18 de Julio" match. */
const ABBREVIATIONS: Readonly<Record<string, string>> = {
  av: "avenida",
  avda: "avenida",
  esq: "esquina",
  gral: "general",
  bv: "bulevar",
  bvar: "bulevar",
  dr: "doctor",
  dra: "doctora",
  cnel: "coronel",
  pje: "pasaje",
  cno: "camino",
  ruta: "ruta",
  rbla: "rambla",
  sta: "santa",
  sto: "santo",
  pdte: "presidente",
};

/** Lower case, no accents, no punctuation, abbreviations written out, one space between words. */
export function normalizeChurchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[ºª°]/g, " ")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ABBREVIATIONS[word] ?? word)
    .join(" ");
}

/**
 * What makes two churches the same one: country, city and address, normalized. The name is left
 * out on purpose: two groups cannot meet at one address under different names.
 */
export function buildChurchDedupeKey(input: {
  country: string;
  city: string;
  address: string;
}): string {
  return [
    input.country.toLowerCase(),
    normalizeChurchText(input.city),
    normalizeChurchText(input.address),
  ].join("|");
}

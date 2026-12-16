import { randomInt } from "node:crypto";
import { CHURCH_CODE_ALPHABET, CHURCH_CODE_LENGTH } from "@ancla/contracts";

/** A random church code from the alphabet without look-alikes (no 0/O, no 1/I). */
export function generateChurchCode(
  pick: (max: number) => number = randomInt,
): string {
  return Array.from(
    { length: CHURCH_CODE_LENGTH },
    () => CHURCH_CODE_ALPHABET[pick(CHURCH_CODE_ALPHABET.length)],
  ).join("");
}

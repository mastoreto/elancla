import { describe, expect, test } from "bun:test";
import { parseAgeKeypair } from "./ageKeypair";

const SAMPLE_OUTPUT = `# created: 2026-12-04T08:00:00Z
# public key: age1qyqszqgpqyqszqgpqyqszqgpqyqszqgpqyqszqgpqyqszqgpqyqs3290gq
AGE-SECRET-KEY-1QYQSZQGPQYQSZQGPQYQSZQGPQYQSZQGPQYQSZQGPQYQSZQGPQYQSZQGPQYQ
`;

describe("parseAgeKeypair", () => {
  test("extracts the public key and keeps the identity file whole", () => {
    const keypair = parseAgeKeypair(SAMPLE_OUTPUT);
    expect(keypair.publicKey).toStartWith("age1");
    expect(keypair.identityFile).toBe(SAMPLE_OUTPUT);
  });

  test("rejects output that is not a key pair", () => {
    expect(() => parseAgeKeypair("nope")).toThrow(
      "Unexpected age-keygen output",
    );
  });
});

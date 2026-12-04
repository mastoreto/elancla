import { runTool } from "../shared/runTool";

export interface AgeKeypair {
  publicKey: string;
  /** Contents of the identity file (the private key, with its comments). */
  identityFile: string;
}

const PUBLIC_KEY_PATTERN = /^# public key: (age1[0-9a-z]+)$/m;

/** Reads the output of `age-keygen`. */
export function parseAgeKeypair(output: string): AgeKeypair {
  const publicKey = output.match(PUBLIC_KEY_PATTERN)?.[1];
  if (!publicKey || !output.includes("AGE-SECRET-KEY-")) {
    throw new Error("Unexpected age-keygen output.");
  }
  return { publicKey, identityFile: output };
}

/** A throwaway key pair: the real one is generated offline by the administrator. */
export async function generateAgeKeypair(): Promise<AgeKeypair> {
  const result = await runTool({
    requires: ["age-keygen"],
    script: "age-keygen",
  });
  if (result.exitCode !== 0)
    throw new Error(`age-keygen failed: ${result.stderr.trim()}`);
  return parseAgeKeypair(new TextDecoder().decode(result.stdout));
}

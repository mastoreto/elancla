import { beforeAll, describe, expect, test } from "bun:test";
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  type JWTPayload,
  SignJWT,
} from "jose";
import { GoogleTokenInvalidError } from "../../domain";
import { createJoseGoogleVerifier } from "./createJoseGoogleVerifier";

const CLIENT_ID = "web-client.apps.googleusercontent.com";
const KEY_ID = "test-key";

let sign: (
  payload: JWTPayload,
  overrides?: { issuer?: string },
) => Promise<string>;
let keys: ReturnType<typeof createLocalJWKSet>;
let verifier: ReturnType<typeof createJoseGoogleVerifier>;

beforeAll(async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: KEY_ID, alg: "RS256" };
  keys = createLocalJWKSet({ keys: [jwk] });
  verifier = createJoseGoogleVerifier(
    [CLIENT_ID, "android-client.apps.googleusercontent.com"],
    keys,
  );
  sign = (payload, overrides) =>
    new SignJWT(payload)
      .setProtectedHeader({ alg: "RS256", kid: KEY_ID })
      .setIssuer(overrides?.issuer ?? "https://accounts.google.com")
      .setAudience(CLIENT_ID)
      .setExpirationTime("10m")
      .sign(privateKey);
});

const valid = { email: "Ana@Example.org", email_verified: true, name: "Ana" };

describe("createJoseGoogleVerifier", () => {
  test("accepts a signed token and normalizes the email", async () => {
    expect(await verifier.verify(await sign(valid))).toEqual({
      email: "ana@example.org",
      name: "Ana",
    });
  });

  test("accepts the bare issuer too", async () => {
    const token = await sign(valid, { issuer: "accounts.google.com" });
    expect((await verifier.verify(token)).email).toBe("ana@example.org");
  });

  test("rejects an email Google did not verify", async () => {
    const token = await sign({ ...valid, email_verified: false });
    await expect(verifier.verify(token)).rejects.toBeInstanceOf(
      GoogleTokenInvalidError,
    );
  });

  test("rejects a token without an email", async () => {
    const token = await sign({ email_verified: true });
    await expect(verifier.verify(token)).rejects.toBeInstanceOf(
      GoogleTokenInvalidError,
    );
  });

  test("rejects a token issued for another client", async () => {
    const other = createJoseGoogleVerifier(
      ["another.apps.googleusercontent.com"],
      keys,
    );
    await expect(other.verify(await sign(valid))).rejects.toBeInstanceOf(
      GoogleTokenInvalidError,
    );
  });

  test("rejects another issuer and garbage", async () => {
    const token = await sign(valid, { issuer: "https://evil.example" });
    await expect(verifier.verify(token)).rejects.toBeInstanceOf(
      GoogleTokenInvalidError,
    );
    await expect(verifier.verify("not-a-jwt")).rejects.toBeInstanceOf(
      GoogleTokenInvalidError,
    );
  });
});

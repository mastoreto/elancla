import { createHash } from "node:crypto";
import type { GoogleSignInTarget } from "@ancla/contracts";
import { jwtVerify, SignJWT } from "jose";
import { GoogleTokenInvalidError } from "../../domain";

const ALGORITHM = "HS256";
const STATE_AUDIENCE = "challenge-google-state";
const HANDOFF_AUDIENCE = "challenge-google-handoff";
/** Time to pick an account at Google. */
const STATE_TTL_SECONDS = 600;
/** Time for the browser to hand the result back to the app or the site. */
const HANDOFF_TTL_SECONDS = 300;

export interface GoogleFlowState {
  organizationId: string;
  participantId: string;
  target: GoogleSignInTarget;
  /** Hash of the app's secret (absent on the web, where the cookie is the proof). */
  challenge: string | null;
}

export interface GoogleHandoff extends GoogleFlowState {
  email: string;
  name: string | null;
}

/** A key of its own, derived from the server secret: these tokens are no session of anything else. */
const keyFrom = (secret: string): Uint8Array =>
  createHash("sha256").update(`challenge-google:${secret}`).digest();

const seconds = (now: Date): number => Math.floor(now.getTime() / 1000);

async function sign(
  payload: Record<string, unknown>,
  options: { secret: string; audience: string; ttl: number; now: Date },
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: ALGORITHM })
    .setAudience(options.audience)
    .setIssuedAt(seconds(options.now))
    .setExpirationTime(seconds(options.now) + options.ttl)
    .sign(keyFrom(options.secret));
}

async function read(
  token: string,
  options: { secret: string; audience: string; now: Date },
): Promise<Record<string, unknown>> {
  try {
    const { payload } = await jwtVerify(token, keyFrom(options.secret), {
      algorithms: [ALGORITHM],
      audience: options.audience,
      currentDate: options.now,
    });
    return payload;
  } catch {
    throw new GoogleTokenInvalidError();
  }
}

function toState(payload: Record<string, unknown>): GoogleFlowState {
  const { org, pid, target, challenge } = payload;
  if (
    typeof org !== "string" ||
    typeof pid !== "string" ||
    (target !== "app" && target !== "web")
  )
    throw new GoogleTokenInvalidError();
  return {
    organizationId: org,
    participantId: pid,
    target,
    challenge: typeof challenge === "string" ? challenge : null,
  };
}

const stateClaims = (state: GoogleFlowState) => ({
  org: state.organizationId,
  pid: state.participantId,
  target: state.target,
  ...(state.challenge ? { challenge: state.challenge } : {}),
});

/** The `state` that travels through Google: who started the sign-in and where it returns. */
export function signGoogleState(
  state: GoogleFlowState,
  secret: string,
  now: Date,
): Promise<string> {
  return sign(stateClaims(state), {
    secret,
    audience: STATE_AUDIENCE,
    ttl: STATE_TTL_SECONDS,
    now,
  });
}

export async function readGoogleState(
  token: string,
  secret: string,
  now: Date,
): Promise<GoogleFlowState> {
  return toState(await read(token, { secret, audience: STATE_AUDIENCE, now }));
}

/** The proof of the email Google confirmed, for the participant that started the sign-in. */
export function signGoogleHandoff(
  handoff: GoogleHandoff,
  secret: string,
  now: Date,
): Promise<string> {
  return sign(
    { ...stateClaims(handoff), email: handoff.email, name: handoff.name },
    { secret, audience: HANDOFF_AUDIENCE, ttl: HANDOFF_TTL_SECONDS, now },
  );
}

export async function readGoogleHandoff(
  token: string,
  secret: string,
  now: Date,
): Promise<GoogleHandoff> {
  const payload = await read(token, {
    secret,
    audience: HANDOFF_AUDIENCE,
    now,
  });
  const { email, name } = payload;
  if (typeof email !== "string" || !email) throw new GoogleTokenInvalidError();
  return {
    ...toState(payload),
    email,
    name: typeof name === "string" ? name : null,
  };
}

/** The PKCE S256 check: the app proves it holds the secret whose hash started the sign-in. */
export function matchesGoogleChallenge(
  verifier: string | undefined,
  challenge: string | null,
): boolean {
  if (challenge === null) return true;
  if (!verifier) return false;
  return (
    createHash("sha256").update(verifier).digest("base64url") === challenge
  );
}

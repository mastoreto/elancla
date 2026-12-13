import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  participantProgressDto,
  participantSessionDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import {
  type ChallengeWorld,
  churchDay,
  createChallengeWorld,
} from "../../../test/support/challengeWorld";
import { createFixtures } from "../../../test/support/fixtures";
import { GoogleTokenInvalidError } from "./domain";
import { type GoogleIdentity, setGoogleTokenVerifierForTests } from "./lib";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);

let world: ChallengeWorld;

/** Stands in for Google: a token is `ok:<email>:<name>`, anything else is rejected. */
const fakeVerifier = {
  async verify(idToken: string): Promise<GoogleIdentity> {
    const [kind, email, name] = idToken.split(":");
    if (kind !== "ok" || !email) throw new GoogleTokenInvalidError();
    return { email, name: name || null };
  },
};

const base = () => `/public/v1/${world.slug}/challenge/participants`;

function as(token: string | null, ip = fixtures.uniqueIp()) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${world.challengeKey}`,
    "X-Challenge-Client-Ip": ip,
  };
  if (token) headers["X-Participant-Token"] = token;
  return (method: string, path: string, body?: unknown) =>
    call(method, `${base()}${path}`, { headers, body });
}

async function newParticipant(): Promise<string> {
  const response = await as(null)("POST", "", { locale: "es", client: "web" });
  return participantSessionDto.parse(await response.json()).token;
}

beforeAll(async () => {
  setGoogleTokenVerifierForTests(fakeVerifier);
  world = await createChallengeWorld(fixtures);
  const edition = await world.createEdition(2027, true, {
    startsOn: churchDay(0),
    releaseMode: "DAILY",
  });
  await world.createDevotional({
    editionId: edition.id,
    day: 1,
    slug: "luz",
  });
});

afterAll(async () => {
  setGoogleTokenVerifierForTests(undefined);
  await db.challengeParticipant.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await world.cleanupAudit();
  await fixtures.cleanup();
});

describe("challenge Google sign-in", () => {
  test("a new email is attached to the calling participant, keeping its token", async () => {
    const email = `ana-${crypto.randomUUID()}@example.org`;
    const token = await newParticipant();
    const response = await as(token)("POST", "/google", {
      idToken: `ok:${email}:Ana Perez`,
    });
    expect(response.status).toBe(200);
    const session = participantSessionDto.parse(await response.json());
    expect(session.token).toBe(token);
    expect(session.participant).toMatchObject({
      registered: true,
      email,
      displayName: "Ana Perez",
    });
  });

  test("a known email signs this device in as its owner and brings the progress", async () => {
    const email = `eva-${crypto.randomUUID()}@example.org`;
    const first = await newParticipant();
    await as(first)("POST", "/google", { idToken: `ok:${email}:Eva` });

    const second = await newParticipant();
    await as(second)("PUT", "/progress/1", {});
    const signedIn = participantSessionDto.parse(
      await (
        await as(second)("POST", "/google", { idToken: `ok:${email}:Eva` })
      ).json(),
    );
    expect(signedIn.token).not.toBe(second);
    expect((await as(second)("GET", "/me")).status).toBe(401);
    const merged = participantProgressDto.parse(
      await (await as(first)("GET", "/progress")).json(),
    );
    expect(merged.entries.map((entry) => entry.day)).toEqual([1]);
  });

  test("the name of Google never replaces one the participant already has", async () => {
    const email = `bea-${crypto.randomUUID()}@example.org`;
    const token = await newParticipant();
    await as(token)("PATCH", "/me", { displayName: "Bea" });
    const session = participantSessionDto.parse(
      await (
        await as(token)("POST", "/google", { idToken: `ok:${email}:Beatriz` })
      ).json(),
    );
    expect(session.participant.displayName).toBe("Bea");
  });

  test("an invalid token is a 401 google_token_invalid and changes nothing", async () => {
    const token = await newParticipant();
    const response = await as(token)("POST", "/google", {
      idToken: "forged:someone@example.org",
    });
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      code: "google_token_invalid",
    });
    const me = await as(token)("GET", "/me");
    expect(await me.json()).toMatchObject({ registered: false, email: null });
  });

  test("it needs a participant token", async () => {
    const response = await as(null)("POST", "/google", {
      idToken: "ok:x@example.org",
    });
    expect(response.status).toBe(401);
  });

  test("without OAuth client IDs it answers 503 google_unavailable", async () => {
    setGoogleTokenVerifierForTests(undefined);
    try {
      const token = await newParticipant();
      const response = await as(token)("POST", "/google", {
        idToken: "ok:x@example.org",
      });
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({
        code: "google_unavailable",
      });
    } finally {
      setGoogleTokenVerifierForTests(fakeVerifier);
    }
  });
});

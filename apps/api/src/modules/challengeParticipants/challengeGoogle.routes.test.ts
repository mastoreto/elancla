import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import {
  googleExchangeDto,
  googleStartDto,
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
import { type GoogleOAuthClient, setGoogleOAuthClientForTests } from "./lib";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);

let world: ChallengeWorld;

const SITE_URL = "https://desafio.example";
const REDIRECT_URI = `${SITE_URL}/api/challenge/google/callback`;

/** Stands in for Google: a code is `ok:<email>:<name>`, anything else is refused. */
const fakeGoogle: GoogleOAuthClient = {
  authorizationUrl: ({ redirectUri, state }) =>
    `https://google.test/auth?${new URLSearchParams({ redirect_uri: redirectUri, state })}`,
  async exchangeCode({ code, redirectUri }) {
    const [kind, email, name] = code.split(":");
    if (kind !== "ok" || !email || redirectUri !== REDIRECT_URI)
      throw new GoogleTokenInvalidError();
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
  setGoogleOAuthClientForTests(fakeGoogle);
  world = await createChallengeWorld(fixtures);
  await db.site.update({
    where: {
      organizationId_kind: {
        organizationId: world.organizationId,
        kind: "CHALLENGE",
      },
    },
    data: { url: `${SITE_URL}/` },
  });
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
  setGoogleOAuthClientForTests(undefined);
  await db.challengeParticipant.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await world.cleanupAudit();
  await fixtures.cleanup();
});

const VERIFIER = "v".repeat(43);
const CHALLENGE = createHash("sha256").update(VERIFIER).digest("base64url");

/** The site key alone: the browser that returns from Google carries no participant token. */
const exchange = (body: unknown) =>
  call("POST", `/public/v1/${world.slug}/challenge/google/exchange`, {
    headers: {
      Authorization: `Bearer ${world.challengeKey}`,
      "X-Challenge-Client-Ip": fixtures.uniqueIp(),
    },
    body,
  });

async function start(token: string, body: unknown = { target: "web" }) {
  const response = await as(token)("POST", "/google/start", body);
  const { url } = googleStartDto.parse(await response.json());
  return new URL(url).searchParams;
}

/** Start, come back from Google with `code`, and finish as `token`. */
async function signIn(token: string, code: string) {
  const state = (await start(token)).get("state") as string;
  const { handoff } = googleExchangeDto.parse(
    await (await exchange({ state, code })).json(),
  );
  return as(token)("POST", "/google/finish", { handoff });
}

describe("challenge Google sign-in through the API", () => {
  test("start sends the browser to Google with the site's callback", async () => {
    const params = await start(await newParticipant());
    expect(params.get("redirect_uri")).toBe(REDIRECT_URI);
    expect(params.get("state")).toBeTruthy();
  });

  test("a new email is attached to the calling participant, keeping its token", async () => {
    const email = `ana-${crypto.randomUUID()}@example.org`;
    const token = await newParticipant();
    const response = await signIn(token, `ok:${email}:Ana Perez`);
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
    await signIn(first, `ok:${email}:Eva`);

    const second = await newParticipant();
    await as(second)("PUT", "/progress/1", {});
    const signedIn = participantSessionDto.parse(
      await (await signIn(second, `ok:${email}:Eva`)).json(),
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
      await (await signIn(token, `ok:${email}:Beatriz`)).json(),
    );
    expect(session.participant.displayName).toBe("Bea");
  });

  test("a cancelled or refused sign-in says where to return, with no proof", async () => {
    const token = await newParticipant();
    const state = (
      await start(token, { target: "app", challenge: CHALLENGE })
    ).get("state") as string;
    for (const body of [{ state }, { state, code: "forged:x@example.org" }]) {
      const response = await exchange(body);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ target: "app", handoff: null });
    }
    const me = await as(token)("GET", "/me");
    expect(await me.json()).toMatchObject({ registered: false, email: null });
  });

  test("a state or a handoff that is not ours is a 401 google_token_invalid", async () => {
    const token = await newParticipant();
    const refusedState = await exchange({ state: "x.y.z", code: "ok:a@b.co" });
    expect(refusedState.status).toBe(401);
    const refusedHandoff = await as(token)("POST", "/google/finish", {
      handoff: "x.y.z",
    });
    expect(refusedHandoff.status).toBe(401);
    expect(await refusedHandoff.json()).toMatchObject({
      code: "google_token_invalid",
    });
  });

  test("only the participant that started can finish", async () => {
    const email = `leo-${crypto.randomUUID()}@example.org`;
    const starter = await newParticipant();
    const state = (await start(starter)).get("state") as string;
    const { handoff } = googleExchangeDto.parse(
      await (await exchange({ state, code: `ok:${email}:Leo` })).json(),
    );
    const other = await newParticipant();
    const stolen = await as(other)("POST", "/google/finish", { handoff });
    expect(stolen.status).toBe(401);
    expect(
      (await as(starter)("POST", "/google/finish", { handoff })).status,
    ).toBe(200);
  });

  test("the app must show the secret behind its challenge", async () => {
    const email = `mia-${crypto.randomUUID()}@example.org`;
    const token = await newParticipant();
    const missing = await as(token)("POST", "/google/start", { target: "app" });
    expect(missing.status).toBe(400);
    const state = (
      await start(token, { target: "app", challenge: CHALLENGE })
    ).get("state") as string;
    const { handoff } = googleExchangeDto.parse(
      await (await exchange({ state, code: `ok:${email}:Mia` })).json(),
    );
    const finish = (verifier?: string) =>
      as(token)("POST", "/google/finish", { handoff, verifier });
    expect((await finish()).status).toBe(401);
    expect((await finish("w".repeat(43))).status).toBe(401);
    expect((await finish(VERIFIER)).status).toBe(200);
  });

  test("start and finish need a participant token", async () => {
    expect(
      (await as(null)("POST", "/google/start", { target: "web" })).status,
    ).toBe(401);
    expect(
      (await as(null)("POST", "/google/finish", { handoff: "x" })).status,
    ).toBe(401);
  });

  test("without the Google client it answers 503 google_unavailable", async () => {
    setGoogleOAuthClientForTests(undefined);
    try {
      const token = await newParticipant();
      const response = await as(token)("POST", "/google/start", {
        target: "web",
      });
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({
        code: "google_unavailable",
      });
    } finally {
      setGoogleOAuthClientForTests(fakeGoogle);
    }
  });
});

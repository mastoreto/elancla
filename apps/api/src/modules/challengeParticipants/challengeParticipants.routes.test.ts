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
import { createRecordingMailer } from "../../../test/support/recordingMailer";
import { setMailerForTests } from "../../core/mail";
import {
  getChallengeStats,
  type PushSender,
  sendChallengeReminders,
} from "./useCases";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const mailer = createRecordingMailer();

let world: ChallengeWorld;
let editionId = "";
let otherChurchKey = "";

const base = () => `/public/v1/${world.slug}/challenge/participants`;

function as(
  token: string | null,
  ip = fixtures.uniqueIp(),
  key = world.challengeKey,
) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    "X-Challenge-Client-Ip": ip,
  };
  if (token) headers["X-Participant-Token"] = token;
  return (method: string, path: string, body?: unknown) =>
    call(method, `${base()}${path}`, { headers, body });
}

async function newParticipant(): Promise<string> {
  const response = await as(null)("POST", "", { locale: "es", client: "web" });
  expect(response.status).toBe(201);
  return participantSessionDto.parse(await response.json()).token;
}

const codeSentTo = (email: string): string => {
  const message = mailer.sent.filter((sent) => sent.to === email).at(-1);
  const code = message?.subject.match(/^(\d{6})/)?.[1];
  if (!code) throw new Error(`No code was sent to ${email}`);
  return code;
};

beforeAll(async () => {
  setMailerForTests(mailer);
  world = await createChallengeWorld(fixtures);
  const edition = await world.createEdition(2027, true, {
    startsOn: churchDay(0),
    releaseMode: "DAILY",
  });
  editionId = edition.id;
  await world.createDevotional({
    editionId,
    day: 1,
    slug: "luz",
  });
  await world.createDevotional({
    editionId,
    day: 2,
    slug: "mar",
  });
  const other = await fixtures.createOrganization("challenge-other");
  otherChurchKey = (
    await fixtures.createSiteKey(other.id, { site: "CHALLENGE" })
  ).key;
});

afterAll(async () => {
  setMailerForTests(undefined);
  await db.challengeParticipant.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await world.cleanupAudit();
  await fixtures.cleanup();
});

describe("challenge participants", () => {
  test("a device gets an anonymous participant with a token", async () => {
    const token = await newParticipant();
    const me = await as(token)("GET", "/me");
    expect(me.status).toBe(200);
    expect(await me.json()).toEqual({
      registered: false,
      email: null,
      displayName: null,
      locale: "es",
      showNameInRanking: false,
    });
  });

  test("without the challenge key, or with the main site's, nothing is reachable", async () => {
    const noKey = await call("POST", base(), {
      body: { locale: "es", client: "web" },
    });
    expect(noKey.status).toBe(401);
    const mainKey = await as(null, undefined, world.mainKey)("POST", "", {
      locale: "es",
      client: "web",
    });
    expect(mainKey.status).toBe(401);
  });

  test("a missing, invented or foreign token is rejected", async () => {
    const token = await newParticipant();
    expect((await as(null)("GET", "/me")).status).toBe(401);
    expect((await as("invented")("GET", "/me")).status).toBe(401);
    const foreign = await call(
      "GET",
      `/public/v1/${world.slug}/challenge/participants/me`,
      {
        headers: {
          Authorization: `Bearer ${otherChurchKey}`,
          "X-Participant-Token": token,
        },
      },
    );
    expect(foreign.status).toBe(401);
  });

  test("a participant token opens no CRM route", async () => {
    const token = await newParticipant();
    const response = await call("GET", "/challenges/editions", {
      headers: { "X-Participant-Token": token },
    });
    expect(response.status).toBe(401);
  });

  test("marks a published day; a scheduled one is not available", async () => {
    const token = await newParticipant();
    const read = await as(token)("PUT", "/progress/1", { quizAnswers: [] });
    expect(read.status).toBe(200);
    const progress = participantProgressDto.parse(await read.json());
    expect(progress.year).toBe(2027);
    expect(progress.entries.map((entry) => entry.day)).toEqual([1]);
    expect((await as(token)("PUT", "/progress/2", {})).status).toBe(404);
  });

  test("one participant never sees another's progress", async () => {
    const ana = await newParticipant();
    const eva = await newParticipant();
    await as(ana)("PUT", "/progress/1", {});
    const evaProgress = participantProgressDto.parse(
      await (await as(eva)("GET", "/progress")).json(),
    );
    expect(evaProgress.entries).toEqual([]);
  });

  test("registering by code keeps the token; signing in elsewhere brings the progress", async () => {
    const email = `ana-${crypto.randomUUID()}@example.org`;
    const first = await newParticipant();
    await as(first)("POST", "/email-code", { email, displayName: "Ana" });
    const attached = await as(first)("POST", "/email-code/verify", {
      email,
      code: codeSentTo(email),
    });
    expect(attached.status).toBe(200);
    const session = participantSessionDto.parse(await attached.json());
    expect(session.token).toBe(first);
    expect(session.participant).toMatchObject({
      registered: true,
      email,
      displayName: "Ana",
    });

    const second = await newParticipant();
    await as(second)("PUT", "/progress/1", {});
    await as(second)("POST", "/email-code", { email });
    const signedIn = participantSessionDto.parse(
      await (
        await as(second)("POST", "/email-code/verify", {
          email,
          code: codeSentTo(email),
        })
      ).json(),
    );
    expect(signedIn.token).not.toBe(second);
    expect((await as(second)("GET", "/me")).status).toBe(401);
    const merged = participantProgressDto.parse(
      await (await as(first)("GET", "/progress")).json(),
    );
    expect(merged.entries.map((entry) => entry.day)).toEqual([1]);
  });

  test("the answer never tells a known email from an unknown one", async () => {
    const token = await newParticipant();
    const unknown = await as(token)("POST", "/email-code", {
      email: `nadie-${crypto.randomUUID()}@example.org`,
    });
    expect(unknown.status).toBe(202);
    expect(await unknown.json()).toEqual({ accepted: true });
  });

  test("a code dies after five wrong attempts", async () => {
    const email = `eva-${crypto.randomUUID()}@example.org`;
    const token = await newParticipant();
    const ip = fixtures.uniqueIp();
    await as(token, ip)("POST", "/email-code", { email });
    const code = codeSentTo(email);
    const wrong = code === "000000" ? "000001" : "000000";
    for (let attempt = 0; attempt < 5; attempt++) {
      expect(
        (
          await as(token, ip)("POST", "/email-code/verify", {
            email,
            code: wrong,
          })
        ).status,
      ).toBe(400);
    }
    const right = await as(token, ip)("POST", "/email-code/verify", {
      email,
      code,
    });
    expect(right.status).toBe(400);
  });

  test("asking for codes from one address is rate limited", async () => {
    const token = await newParticipant();
    const ip = fixtures.uniqueIp();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const response = await as(token, ip)("POST", "/email-code", {
        email: `limite-${i}-${crypto.randomUUID()}@example.org`,
      });
      statuses.push(response.status);
    }
    expect(statuses.at(-1)).toBe(429);
  });

  test("deleting yourself erases everything", async () => {
    const token = await newParticipant();
    await as(token)("PUT", "/progress/1", {});
    expect((await as(token)("DELETE", "/me")).status).toBe(204);
    expect((await as(token)("GET", "/me")).status).toBe(401);
  });
});

describe("reminders and totals", () => {
  const subscription = (endpoint: string) => ({
    endpoint,
    keys: { p256dh: "p256dh-key", auth: "auth-key" },
    timezone: "UTC",
  });
  /** A reminder due right now in UTC: the current time rounded down to five minutes. */
  const reminderNow = (now: Date, id = "morning", enabled = true) => ({
    id,
    hour: now.getUTCHours(),
    minute: now.getUTCMinutes() - (now.getUTCMinutes() % 5),
    enabled,
  });

  test("reminds who has not read today, and drops a gone browser", async () => {
    const now = new Date();
    const settings = { reminders: [reminderNow(now)], releaseNotice: false };
    const reader = await newParticipant();
    const pending = await newParticipant();
    const gone = await newParticipant();
    const readerEndpoint = `https://push.example/${crypto.randomUUID()}`;
    const pendingEndpoint = `https://push.example/${crypto.randomUUID()}`;
    const goneEndpoint = `https://push.example/${crypto.randomUUID()}`;
    await as(reader)("PUT", "/progress/1", {});
    for (const [token, endpoint] of [
      [reader, readerEndpoint],
      [pending, pendingEndpoint],
      [gone, goneEndpoint],
    ] as const) {
      expect((await as(token)("PUT", "/reminders", settings)).status).toBe(200);
      expect(
        (await as(token)("PUT", "/push-subscription", subscription(endpoint)))
          .status,
      ).toBe(204);
    }

    const delivered: string[] = [];
    const sender: PushSender = async ({ endpoint }) => {
      if (endpoint === goneEndpoint) return "gone";
      delivered.push(endpoint);
      return "sent";
    };
    await sendChallengeReminders({ now, sender });
    expect(delivered).toContain(pendingEndpoint);
    expect(delivered).not.toContain(readerEndpoint);
    const left = await db.challengePushSubscription.count({
      where: { endpoint: goneEndpoint },
    });
    expect(left).toBe(0);

    delivered.length = 0;
    await sendChallengeReminders({ now, sender });
    expect(delivered).not.toContain(pendingEndpoint);
  });

  test("a switched-off reminder stays quiet and the list is capped at three", async () => {
    const now = new Date();
    const token = await newParticipant();
    const endpoint = `https://push.example/${crypto.randomUUID()}`;
    await as(token)("PUT", "/push-subscription", subscription(endpoint));
    await as(token)("PUT", "/reminders", {
      reminders: [reminderNow(now, "off", false)],
      releaseNotice: false,
    });
    const delivered: string[] = [];
    const sender: PushSender = async (target) => {
      delivered.push(target.endpoint);
      return "sent";
    };
    await sendChallengeReminders({ now, sender });
    expect(delivered).not.toContain(endpoint);

    const four = ["a", "b", "c", "d"].map((id) => reminderNow(now, id));
    expect(
      (
        await as(token)("PUT", "/reminders", {
          reminders: four,
          releaseNotice: false,
        })
      ).status,
    ).toBe(400);
    const saved = await (await as(token)("GET", "/reminders")).json();
    expect(saved.reminders).toHaveLength(1);
  });

  test("the totals count anonymous and registered people alike", async () => {
    const stats = await getChallengeStats(
      world.organizationId,
      editionId,
      new Date(),
    );
    expect(stats.participants).toBeGreaterThan(0);
    expect(stats.byClient.web).toBe(stats.participants);
    expect(stats.registered).toBeGreaterThanOrEqual(1);
    expect(stats.readToday).toBeGreaterThan(0);
  });
});

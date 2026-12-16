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

const fixtures = createFixtures();
const call = createApiCaller(fixtures);

let world: ChallengeWorld;
let editionId = "";

const site = (token?: string) => ({
  Authorization: `Bearer ${world.challengeKey}`,
  "X-Challenge-Client-Ip": fixtures.uniqueIp(),
  ...(token ? { "X-Participant-Token": token } : {}),
});
const participants = () => `/public/v1/${world.slug}/challenge/participants`;

async function newParticipant(): Promise<string> {
  const response = await call("POST", participants(), {
    headers: site(),
    body: { locale: "es", client: "web" },
  });
  return participantSessionDto.parse(await response.json()).token;
}
const read = async (token: string, day: number) =>
  participantProgressDto.parse(
    await (
      await call("PUT", `${participants()}/progress/${day}`, {
        headers: site(token),
        body: {},
      })
    ).json(),
  );
const recoveryOf = (progress: Awaited<ReturnType<typeof read>>, day: number) =>
  progress.entries.find((entry) => entry.day === day)?.recovery;

beforeAll(async () => {
  world = await createChallengeWorld(fixtures);
  // Released one a day since five days ago: days 1 to 6 are out and day 6 is today.
  editionId = (
    await world.createEdition(2027, true, {
      startsOn: churchDay(-5),
      releaseMode: "DAILY",
    })
  ).id;
  for (let day = 1; day <= 6; day++) {
    await world.createDevotional({ editionId, day, slug: `dia-${day}` });
  }
});

afterAll(async () => {
  await db.challengeParticipant.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await world.cleanupAudit();
  await fixtures.cleanup();
});

describe("the grace save", () => {
  test("today's reading is on time and keeps the grace unspent", async () => {
    const token = await newParticipant();
    const progress = await read(token, 6);
    expect(recoveryOf(progress, 6)).toBe("on_time");
    expect(progress.grace).toEqual({ used: false, coveredThroughDay: null });
    expect(progress.points.total).toBe(10);
  });

  test("the first late day spends the grace and every overdue day keeps its points", async () => {
    const token = await newParticipant();
    await read(token, 6);
    const first = await read(token, 3);
    expect(recoveryOf(first, 3)).toBe("grace");
    // Days 1 to 5 were overdue: all of them are covered.
    expect(first.grace).toMatchObject({ used: true, coveredThroughDay: 5 });
    const second = await read(token, 5);
    expect(recoveryOf(second, 5)).toBe("grace");
    expect(second.points.total).toBe(30);
  });

  test("a day that goes overdue after the grace was spent counts half", async () => {
    const token = await newParticipant();
    await read(token, 3);
    // The grace covered days 1 to 5; day 6 is today, so make the grace cover less to simulate a
    // day that went overdue afterwards (releases cannot be advanced in a test).
    await db.challengeStreakGrace.updateMany({
      where: { editionId },
      data: { coveredThroughDay: 3 },
    });
    const late = await read(token, 5);
    expect(recoveryOf(late, 5)).toBe("halved");
    // Day 3 full (10) + day 5 halved (5).
    expect(late.points.total).toBe(15);
    expect(late.grace.coveredThroughDay).toBe(3);
  });

  test("sending a day again keeps how it was first counted", async () => {
    const token = await newParticipant();
    await read(token, 4);
    const again = await read(token, 4);
    expect(recoveryOf(again, 4)).toBe("grace");
    expect(again.points.total).toBe(10);
  });
});

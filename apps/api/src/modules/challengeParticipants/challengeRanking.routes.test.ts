import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  participantProgressDto,
  participantSessionDto,
  publicChallengeRankingDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import {
  type ChallengeWorld,
  churchDay,
  createChallengeWorld,
} from "../../../test/support/challengeWorld";
import { createFixtures } from "../../../test/support/fixtures";
import { getChallengeRanking } from "./useCases";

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
const ranking = (query = "", token?: string) =>
  call("GET", `/public/v1/${world.slug}/challenge/ranking${query}`, {
    headers: site(token),
  });

async function newParticipant(): Promise<string> {
  const response = await call("POST", participants(), {
    headers: site(),
    body: { locale: "es", client: "web" },
  });
  return participantSessionDto.parse(await response.json()).token;
}
const put = (token: string, day: number, body: unknown) =>
  call("PUT", `${participants()}/progress/${day}`, {
    headers: site(token),
    body,
  });
const patchName = (token: string, show: boolean) =>
  call("PATCH", `${participants()}/preferences`, {
    headers: site(token),
    body: { showNameInRanking: show },
  });

beforeAll(async () => {
  world = await createChallengeWorld(fixtures);
  editionId = (
    await world.createEdition(2027, true, { startsOn: churchDay(0) })
  ).id;
  // Day 1 is an article, day 2 a stand-alone quiz (correct answer: option 0), day 8 is week 2.
  await world.createDevotional({ editionId, day: 1, slug: "luz" });
  await world.createDevotional({
    editionId,
    day: 2,
    slug: "mar",
    kind: "quiz",
  });
  await world.createDevotional({ editionId, day: 8, slug: "sol" });
});

afterAll(async () => {
  await db.challengeParticipant.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await world.cleanupAudit();
  await fixtures.cleanup();
});

describe("challenge points and ranking", () => {
  test("progress carries the points in total and by week", async () => {
    const token = await newParticipant();
    await put(token, 1, {});
    const response = await put(token, 2, { quizAnswers: [0, 1] });
    const progress = participantProgressDto.parse(await response.json());
    // Reading 10; quiz 5 + one hit 5.
    expect(progress.points).toEqual({ total: 20, byWeek: { "1": 20 } });
    await put(token, 8, {});
    const later = participantProgressDto.parse(
      await (
        await call("GET", `${participants()}/progress`, {
          headers: site(token),
        })
      ).json(),
    );
    expect(later.points).toEqual({ total: 30, byWeek: { "1": 20, "2": 10 } });
  });

  test("the public top shows names only for those who opted in", async () => {
    const ana = await newParticipant();
    const eva = await newParticipant();
    await call("PATCH", `${participants()}/me`, {
      headers: site(ana),
      body: { displayName: "Ana" },
    });
    await call("PATCH", `${participants()}/me`, {
      headers: site(eva),
      body: { displayName: "Eva" },
    });
    await put(ana, 1, {});
    await put(ana, 2, { quizAnswers: [0, 0] });
    await put(eva, 1, {});
    const shown = await patchName(ana, true);
    expect(
      ((await shown.json()) as { showNameInRanking: boolean })
        .showNameInRanking,
    ).toBe(true);

    const body = publicChallengeRankingDto.parse(
      await (await ranking()).json(),
    );
    expect(body.week).toBeNull();
    expect(body.weeks).toBe(2);
    expect(body.me).toBeUndefined();
    const names = body.top.map((entry) => entry.name);
    expect(names).toContain("Ana");
    expect(names).not.toContain("Eva");
    expect(body.top.map((entry) => entry.position)).toEqual(
      [...body.top.map((entry) => entry.position)].sort((a, b) => a - b),
    );
    expect(JSON.stringify(body)).not.toContain("Eva");
  });

  test("a valid token adds my place; an invalid one is ignored; weeks filter", async () => {
    const token = await newParticipant();
    await put(token, 8, {});
    const mine = publicChallengeRankingDto.parse(
      await (await ranking("?week=2", token)).json(),
    );
    expect(mine.week).toBe(2);
    expect(mine.me?.points).toBe(10);
    expect(mine.top.every((entry) => entry.points <= 10)).toBe(true);
    const invalid = await ranking("", "invented");
    expect(invalid.status).toBe(200);
    expect(
      publicChallengeRankingDto.parse(await invalid.json()).me,
    ).toBeUndefined();
  });

  test("a week outside the edition or a missing key is refused", async () => {
    expect((await ranking("?week=9")).status).toBe(400);
    const noKey = await call(
      "GET",
      `/public/v1/${world.slug}/challenge/ranking`,
    );
    expect(noKey.status).toBe(401);
  });

  test("the CRM ranking lists registered people with their points", async () => {
    const result = await getChallengeRanking({
      organizationId: world.organizationId,
      editionId,
    });
    const named = result.rows.filter((row) => row.displayName !== null);
    expect(named.map((row) => row.displayName).sort()).toEqual(["Ana", "Eva"]);
    expect(result.rows[0]?.position).toBe(1);
    expect(result.days.sort((a, b) => a - b)).toEqual([1, 2, 8]);
  });

  test("between editions the ranking is the last one's final ranking; without any, empty", async () => {
    await db.challengeEdition.updateMany({
      where: { organizationId: world.organizationId },
      data: { isActive: false },
    });
    const between = publicChallengeRankingDto.parse(
      await (await ranking()).json(),
    );
    expect(between.top.length).toBeGreaterThan(0);

    await db.challengeEdition.updateMany({
      where: { organizationId: world.organizationId },
      data: { firstActivatedAt: null },
    });
    const body = publicChallengeRankingDto.parse(
      await (await ranking()).json(),
    );
    expect(body).toEqual({ week: null, currentWeek: null, weeks: 0, top: [] });
  });
});

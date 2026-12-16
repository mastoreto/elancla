import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  adminContextDto,
  adminPenaltiesDto,
  adminRankingDto,
  churchMeDto,
  fairPlaySettingsDto,
  participantSessionDto,
  publicChallengeRankingDto,
  quizAttemptDto,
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

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const mailer = createRecordingMailer();

let world: ChallengeWorld;
let editionId = "";
let quizDevotional = "";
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

/** A participant with a verified email (an account). */
async function newAccount(): Promise<{ token: string; email: string }> {
  const token = await newParticipant();
  const email = `iglesia-${crypto.randomUUID()}@example.org`;
  await as(token)("POST", "/email-code", { email, displayName: "Marta" });
  const code = mailer.sent
    .filter((sent) => sent.to === email)
    .at(-1)
    ?.subject.match(/^(\d{6})/)?.[1];
  const verified = await as(token)("POST", "/email-code/verify", {
    email,
    code,
  });
  expect(verified.status).toBe(200);
  return { token, email };
}

const addressOf = (index: number) => ({
  name: `Iglesia ${index}`,
  country: "uy",
  city: "Montevideo",
  address: `Av. 8 de Octubre ${1000 + index}`,
});

async function createChurch(token: string, index: number, ip?: string) {
  return as(token, ip)("POST", "/churches", addressOf(index));
}

async function idOf(token: string): Promise<string> {
  const row = await db.challengeParticipantToken.findFirstOrThrow({
    where: { tokenHash: await hash(token) },
  });
  return row.participantId;
}
async function hash(token: string): Promise<string> {
  const { hashParticipantToken } = await import("./domain");
  return hashParticipantToken(token);
}

beforeAll(async () => {
  setMailerForTests(mailer);
  world = await createChallengeWorld(fixtures);
  const edition = await world.createEdition(2027, true, {
    startsOn: churchDay(0),
  });
  editionId = edition.id;
  await world.createDevotional({ editionId, day: 1, slug: "luz" });
  quizDevotional = await world.createDevotional({
    editionId,
    day: 2,
    slug: "mar",
    kind: "quiz",
  });
});

afterAll(async () => {
  setMailerForTests(undefined);
  await db.challengeParticipant.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await world.cleanupAudit();
  await fixtures.cleanup();
});

describe("churches", () => {
  test("the host code leads to El Ancla even in a church that had none", async () => {
    const token = await newParticipant();
    const preview = await as(token)("GET", "/churches/ancla7");
    expect(preview.status).toBe(200);
    expect(await preview.json()).toMatchObject({
      name: "El Ancla",
      city: "Montevideo",
    });
    expect((await as(token)("GET", "/churches/ZZZZZZ")).status).toBe(404);
  });

  test("anyone joins with a code, no account needed, and leaves", async () => {
    const token = await newParticipant();
    const joined = await as(token)("PUT", "/me/church", { code: " ancla7 " });
    expect(joined.status).toBe(200);
    const me = churchMeDto.parse(await joined.json());
    expect(me.church?.name).toBe("El Ancla");
    expect(me.adminRole).toBeNull();
    const left = churchMeDto.parse(
      await (await as(token)("DELETE", "/me/church")).json(),
    );
    expect(left.church).toBeNull();
  });

  test("creating a church needs an account; the creator joins and administers it", async () => {
    const anonymous = await newParticipant();
    const refused = await createChurch(anonymous, 1);
    expect(refused.status).toBe(403);
    expect(((await refused.json()) as { code: string }).code).toBe(
      "account_required",
    );

    const { token } = await newAccount();
    const created = await createChurch(token, 1);
    expect(created.status).toBe(201);
    const me = churchMeDto.parse(await created.json());
    expect(me.church?.code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(me.church?.country).toBe("UY");
    expect(me.adminRole).toBe("church");
  });

  test("a second church at the same address is refused, whatever the spelling", async () => {
    const first = await newAccount();
    expect((await createChurch(first.token, 2)).status).toBe(201);
    const second = await newAccount();
    const duplicate = await as(second.token)("POST", "/churches", {
      name: "Otro nombre",
      country: "UY",
      city: "MONTEVIDÉO",
      address: "avenida 8 de octubre, 1002",
    });
    expect(duplicate.status).toBe(409);
    expect(((await duplicate.json()) as { code: string }).code).toBe(
      "church_exists",
    );
  });

  test("a person creates at most three churches a day", async () => {
    const { token } = await newAccount();
    for (const index of [10, 11, 12]) {
      expect((await createChurch(token, index)).status).toBe(201);
    }
    expect((await createChurch(token, 13)).status).toBe(429);
  });

  test("changing church is only possible during the first week of the edition", async () => {
    const owner = await newAccount();
    const created = churchMeDto.parse(
      await (await createChurch(owner.token, 20)).json(),
    );
    const member = await newParticipant();
    expect(
      (await as(member)("PUT", "/me/church", { code: "ANCLA7" })).status,
    ).toBe(200);
    expect(
      (await as(member)("PUT", "/me/church", { code: created.church?.code }))
        .status,
    ).toBe(200);
    await db.challengeEdition.update({
      where: { id: editionId },
      data: { startsOn: new Date(`${churchDay(-30)}T00:00:00Z`) },
    });
    try {
      const closed = await as(member)("PUT", "/me/church", { code: "ANCLA7" });
      expect(closed.status).toBe(403);
      expect(((await closed.json()) as { code: string }).code).toBe(
        "church_change_closed",
      );
      // A first join is never blocked.
      const fresh = await newParticipant();
      expect(
        (await as(fresh)("PUT", "/me/church", { code: "ANCLA7" })).status,
      ).toBe(200);
    } finally {
      await db.challengeEdition.update({
        where: { id: editionId },
        data: { startsOn: new Date(`${churchDay(0)}T00:00:00Z`) },
      });
    }
  });

  test("the church ranking counts only its members", async () => {
    const owner = await newAccount();
    const created = churchMeDto.parse(
      await (await createChurch(owner.token, 30)).json(),
    );
    const member = await newParticipant();
    await as(member)("PUT", "/me/church", { code: created.church?.code });
    await as(member)("PUT", "/progress/1", {});
    const outsider = await newParticipant();
    await as(outsider)("PUT", "/progress/1", {});

    const response = await call(
      "GET",
      `/public/v1/${world.slug}/challenge/ranking?scope=church`,
      {
        headers: {
          Authorization: `Bearer ${world.challengeKey}`,
          "X-Challenge-Client-Ip": fixtures.uniqueIp(),
          "X-Participant-Token": member,
        },
      },
    );
    const ranking = publicChallengeRankingDto.parse(await response.json());
    expect(ranking.scope).toBe("church");
    expect(ranking.churchName).toBe("Iglesia 30");
    expect(ranking.top).toHaveLength(1);
    expect(ranking.me?.points).toBeGreaterThan(0);

    const noChurch = await call(
      "GET",
      `/public/v1/${world.slug}/challenge/ranking?scope=church`,
      {
        headers: {
          Authorization: `Bearer ${world.challengeKey}`,
          "X-Challenge-Client-Ip": fixtures.uniqueIp(),
          "X-Participant-Token": outsider,
        },
      },
    );
    expect(publicChallengeRankingDto.parse(await noChurch.json()).top).toEqual(
      [],
    );
  });
});

describe("administration", () => {
  test("someone who administers nothing is refused, and the check is on the server", async () => {
    const token = await newParticipant();
    for (const path of [
      "/admin",
      "/admin/ranking",
      "/admin/penalties",
      "/admin/admins",
    ]) {
      const response = await as(token)("GET", path);
      expect(response.status).toBe(403);
      expect(((await response.json()) as { code: string }).code).toBe(
        "not_admin",
      );
    }
  });

  test("a church admin sees only their church and never an email", async () => {
    const owner = await newAccount();
    const mine = churchMeDto.parse(
      await (await createChurch(owner.token, 40)).json(),
    );
    const other = await newAccount();
    const theirs = churchMeDto.parse(
      await (await createChurch(other.token, 41)).json(),
    );

    const member = await newParticipant();
    await as(member)("PUT", "/me/church", { code: mine.church?.code });
    await as(member)("PUT", "/progress/1", {});
    const stranger = await newParticipant();
    await as(stranger)("PUT", "/me/church", { code: theirs.church?.code });
    await as(stranger)("PUT", "/progress/1", {});

    const context = adminContextDto.parse(
      await (await as(owner.token)("GET", "/admin")).json(),
    );
    expect(context.role).toBe("church");
    expect(context.churches.map((church) => church.name)).toEqual([
      "Iglesia 40",
    ]);

    const ranking = adminRankingDto.parse(
      await (await as(owner.token)("GET", "/admin/ranking")).json(),
    );
    expect(ranking.items.map((row) => row.churchName)).toEqual([
      "Iglesia 40",
      "Iglesia 40",
    ]);
    expect(JSON.stringify(ranking)).not.toContain(owner.email);
    const withDays = ranking.items.find((row) => row.points > 0);
    expect(withDays?.dayPoints).toEqual([{ day: 1, points: withDays?.points }]);

    const foreign = await as(owner.token)(
      "GET",
      `/admin/ranking?churchId=${theirs.church?.id}`,
    );
    expect(foreign.status).toBe(403);
  });

  test("forgiving a penalty makes the leaves cost nothing everywhere", async () => {
    const owner = await newAccount();
    const mine = churchMeDto.parse(
      await (await createChurch(owner.token, 50)).json(),
    );
    const member = await newParticipant();
    await as(member)("PUT", "/me/church", { code: mine.church?.code });
    await as(member)("PUT", "/progress/2", {});
    const memberId = await idOf(member);
    const attempt = await db.challengeQuizAttempt.create({
      data: {
        participantId: memberId,
        devotionalId: quizDevotional,
        locale: "es",
        level: 1,
        questions: [{ prompt: "p", options: ["a", "b"], correctIndex: 0 }],
        startedAt: new Date(),
        expiresAt: new Date(Date.now() + 600_000),
        submittedAt: new Date(),
        answers: [0],
        correctCount: 1,
        correctPoints: 5,
        leaves: [new Date(), new Date()],
        penaltyPoints: 30,
        points: 0,
      },
    });
    const pointsOf = async (): Promise<number> => {
      const ranking = adminRankingDto.parse(
        await (await as(owner.token)("GET", "/admin/ranking")).json(),
      );
      return (
        ranking.items.find((row) => row.participantId === memberId)?.points ??
        -1
      );
    };
    const before = await pointsOf();

    const listed = adminPenaltiesDto.parse(
      await (await as(owner.token)("GET", "/admin/penalties")).json(),
    );
    expect(listed.items).toHaveLength(1);
    expect(listed.items[0]).toMatchObject({
      leaves: 2,
      penaltyPoints: 15,
      forgiven: false,
      day: 2,
    });

    const forgiven = await as(owner.token)(
      "POST",
      `/admin/penalties/${attempt.id}/forgive`,
    );
    expect(forgiven.status).toBe(204);
    // 5 for answering + 5 for the hit, with the 15 of the leaves no longer taken off.
    expect(before).toBe(0);
    expect(await pointsOf()).toBe(10);
    const after = adminPenaltiesDto.parse(
      await (await as(owner.token)("GET", "/admin/penalties")).json(),
    );
    expect(after.items[0]).toMatchObject({ penaltyPoints: 0, forgiven: true });
    // Again: nothing changes.
    expect(
      (await as(owner.token)("POST", `/admin/penalties/${attempt.id}/forgive`))
        .status,
    ).toBe(204);

    const stranger = await newAccount();
    await createChurch(stranger.token, 51);
    expect(
      (
        await as(stranger.token)(
          "POST",
          `/admin/penalties/${attempt.id}/forgive`,
        )
      ).status,
    ).toBe(404);
  });

  test("the fair-play notice is per church, in the participant's language, and can be turned off", async () => {
    const owner = await newAccount();
    const mine = churchMeDto.parse(
      await (await createChurch(owner.token, 60)).json(),
    );
    const churchId = mine.church?.id;
    const member = await newParticipant();
    await as(member)("PUT", "/me/church", { code: mine.church?.code });

    const stateOf = async () =>
      quizAttemptDto.parse(await (await as(member)("GET", "/quiz/2")).json());
    expect(await stateOf()).toEqual({
      status: "not_started",
      fairPlay: { enabled: true, message: null },
    });

    const saved = await as(owner.token)(
      "PUT",
      `/admin/churches/${churchId}/fair-play`,
      {
        enabled: true,
        messages: { es: "Sin trampas, hermano.", en: "  " },
      },
    );
    expect(saved.status).toBe(200);
    expect(fairPlaySettingsDto.parse(await saved.json()).messages).toEqual({
      es: "Sin trampas, hermano.",
    });
    expect(await stateOf()).toEqual({
      status: "not_started",
      fairPlay: { enabled: true, message: "Sin trampas, hermano." },
    });

    await as(owner.token)("PUT", `/admin/churches/${churchId}/fair-play`, {
      enabled: false,
      messages: {},
    });
    expect(await stateOf()).toEqual({
      status: "not_started",
      fairPlay: { enabled: false, message: null },
    });
    // The rules still apply: the quiz starts and its time limit is there.
    const started = quizAttemptDto.parse(
      await (await as(member)("POST", "/quiz/2/start", {})).json(),
    );
    expect(started.status).toBe("open");

    const other = await newAccount();
    await createChurch(other.token, 61);
    expect(
      (await as(other.token)("GET", `/admin/churches/${churchId}/fair-play`))
        .status,
    ).toBe(403);
  });

  test("administrators are added by the email of a member and removed by others, never by themselves", async () => {
    const owner = await newAccount();
    const mine = churchMeDto.parse(
      await (await createChurch(owner.token, 70)).json(),
    );
    const helper = await newAccount();
    await as(helper.token)("PUT", "/me/church", { code: mine.church?.code });
    const outsider = await newAccount();

    const notMember = await as(owner.token)("POST", "/admin/admins", {
      email: outsider.email,
    });
    expect(notMember.status).toBe(400);
    const unknown = await as(owner.token)("POST", "/admin/admins", {
      email: "nadie@example.org",
    });
    expect(unknown.status).toBe(404);
    expect(
      (await as(owner.token)("POST", "/admin/admins", { email: helper.email }))
        .status,
    ).toBe(204);
    expect(
      adminContextDto.parse(
        await (await as(helper.token)("GET", "/admin")).json(),
      ).role,
    ).toBe("church");

    const helperId = await idOf(helper.token);
    expect(
      (
        await as(owner.token)(
          "DELETE",
          `/admin/admins/${await idOf(owner.token)}`,
        )
      ).status,
    ).toBe(403);
    expect(
      (await as(owner.token)("DELETE", `/admin/admins/${helperId}`)).status,
    ).toBe(204);
    expect((await as(helper.token)("GET", "/admin")).status).toBe(403);
  });

  test("a church admin who leaves the church stops administering it", async () => {
    const owner = await newAccount();
    await createChurch(owner.token, 80);
    await as(owner.token)("DELETE", "/me/church");
    expect((await as(owner.token)("GET", "/admin")).status).toBe(403);
  });

  test("the first Challenge Admin comes from the CRM and sees every church", async () => {
    const person = await newAccount();
    await createChurch(person.token, 90);
    const outsider = await newAccount();
    await createChurch(outsider.token, 91);
    await db.challengeAdmin.upsert({
      where: { participantId: await idOf(person.token) },
      create: {
        organizationId: world.organizationId,
        participantId: await idOf(person.token),
        role: "CHALLENGE",
      },
      update: { role: "CHALLENGE", churchId: null },
    });
    const context = adminContextDto.parse(
      await (await as(person.token)("GET", "/admin")).json(),
    );
    expect(context.role).toBe("challenge");
    expect(context.churches.map((church) => church.name)).toEqual(
      expect.arrayContaining(["Iglesia 90", "Iglesia 91"]),
    );
    // Adds a church admin of any church, by the email of a member.
    const target = await newAccount();
    const churchOf91 = churchMeDto.parse(
      await (await as(outsider.token)("GET", "/me/church")).json(),
    );
    await as(target.token)("PUT", "/me/church", {
      code: churchOf91.church?.code,
    });
    const added = await as(person.token)("POST", "/admin/admins", {
      email: target.email,
      churchId: churchOf91.church?.id,
    });
    expect(added.status).toBe(204);
  });
});

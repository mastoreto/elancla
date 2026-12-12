import {
  challengeDayParams,
  createParticipantBody,
  deletePushSubscriptionBody,
  emailCodeAcceptedDto,
  googleSignInBody,
  markDayReadBody,
  participantMeDto,
  participantProgressDto,
  participantSessionDto,
  publicChallengeRankingDto,
  publicChallengeRankingQuery,
  pushPublicKeyDto,
  requestEmailCodeBody,
  savePushSubscriptionBody,
  updateParticipantBody,
  updateParticipantPreferencesBody,
  verifyEmailCodeBody,
} from "@ancla/contracts";
import { createRoute, z } from "@hono/zod-openapi";
import type { Context } from "hono";
import type { AppEnv } from "../../core/context";
import { createRouter } from "../../core/createApp";
import { rateLimit } from "../../core/http";
import { jsonResponse, problemResponse } from "../../core/openapi";
import { anonymousAuditSource } from "../newsletter";
import { requireChallengeSiteKey } from "../public";
import {
  findOptionalParticipant,
  participantOf,
  requireParticipant,
  trustChallengeClientIp,
} from "./guards";
import {
  createParticipant,
  deleteParticipant,
  deletePushSubscription,
  getParticipantProgress,
  getPublicChallengeRanking,
  getPushPublicKey,
  markDayRead,
  requestEmailCode,
  savePushSubscription,
  signInWithGoogle,
  toParticipantMe,
  updateParticipant,
  updateParticipantPreferences,
  verifyEmailCode,
} from "./useCases";

/*
 * The participant API of the challenge (D-62), read only through the challenge site (D-63): every
 * route needs its CHALLENGE key, and all but `POST participants` the participant's device token.
 */

const TAGS = ["challenge-participants"];
const BASE = "/{churchSlug}/challenge/participants";
const churchParams = z.object({ churchSlug: z.string() });
const dayParams = churchParams.extend(challengeDayParams.shape);
const TEN_MINUTES = 600;

// Generous: a whole congregation can share the church's wifi address.
const CREATE_LIMIT = {
  name: "challenge-participant-create",
  max: 60,
  windowSeconds: TEN_MINUTES,
};
const CODE_LIMIT = {
  name: "challenge-email-code",
  max: 5,
  windowSeconds: TEN_MINUTES,
};
const VERIFY_LIMIT = {
  name: "challenge-email-verify",
  max: 20,
  windowSeconds: TEN_MINUTES,
};
const GOOGLE_LIMIT = {
  name: "challenge-google-sign-in",
  max: 20,
  windowSeconds: TEN_MINUTES,
};
const WRITE_LIMIT = {
  name: "challenge-participant-write",
  max: 300,
  windowSeconds: TEN_MINUTES,
};

const RANKING_LIMIT = {
  name: "challenge-ranking",
  max: 120,
  windowSeconds: TEN_MINUTES,
};

const site = [requireChallengeSiteKey, trustChallengeClientIp];
const participant = (limit?: typeof WRITE_LIMIT) => [
  ...site,
  ...(limit ? [rateLimit(limit)] : []),
  requireParticipant,
];

const json = <T extends z.ZodType>(schema: T) => ({
  body: { required: true, content: { "application/json": { schema } } },
});

const unauthorized = {
  401: problemResponse(
    "The site key or the participant token is missing or invalid",
  ),
};

const orgOf = (c: Context<AppEnv>): string =>
  c.get("ctx").organizationId as string;

const createRouteDef = createRoute({
  method: "post",
  path: BASE,
  tags: TAGS,
  summary:
    "A new anonymous participant; the token of this device comes only in this answer.",
  middleware: [...site, rateLimit(CREATE_LIMIT)],
  request: { params: churchParams, ...json(createParticipantBody) },
  responses: {
    201: jsonResponse("Created", participantSessionDto),
    400: problemResponse("The body is not valid"),
    401: problemResponse("The site key is missing or invalid"),
    429: problemResponse("Too many requests from that address"),
  },
});

const meRoute = createRoute({
  method: "get",
  path: `${BASE}/me`,
  tags: TAGS,
  summary: "The participant of this device.",
  middleware: participant(),
  request: { params: churchParams },
  responses: {
    200: jsonResponse("The participant", participantMeDto),
    ...unauthorized,
  },
});

const updateMeRoute = createRoute({
  method: "patch",
  path: `${BASE}/me`,
  tags: TAGS,
  summary: "Changes the name or the language.",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams, ...json(updateParticipantBody) },
  responses: {
    200: jsonResponse("The participant", participantMeDto),
    400: problemResponse("The body is not valid"),
    ...unauthorized,
  },
});

const updatePreferencesRoute = createRoute({
  method: "patch",
  path: `${BASE}/preferences`,
  tags: TAGS,
  summary:
    "Changes the opt-in preferences, such as showing the name in the ranking.",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams, ...json(updateParticipantPreferencesBody) },
  responses: {
    200: jsonResponse("The participant", participantMeDto),
    400: problemResponse("The body is not valid"),
    ...unauthorized,
  },
});

const rankingRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/challenge/ranking",
  tags: TAGS,
  summary:
    "Top 10 of the active edition (total, or one week). Names only for participants who opted in. With a valid participant token it adds the caller's own place.",
  middleware: [...site, rateLimit(RANKING_LIMIT)],
  request: { params: churchParams, query: publicChallengeRankingQuery },
  responses: {
    200: jsonResponse("The ranking", publicChallengeRankingDto),
    400: problemResponse("The week is not valid"),
    401: problemResponse("The site key is missing or invalid"),
    429: problemResponse("Too many requests from that address"),
  },
});

const deleteMeRoute = createRoute({
  method: "delete",
  path: `${BASE}/me`,
  tags: TAGS,
  summary:
    "Erases the participant with their devices, progress and reminders (Ley 18.331).",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams },
  responses: { 204: { description: "Erased" }, ...unauthorized },
});

const progressRoute = createRoute({
  method: "get",
  path: `${BASE}/progress`,
  tags: TAGS,
  summary: "The days read in the active edition.",
  middleware: participant(),
  request: { params: churchParams },
  responses: {
    200: jsonResponse("The progress", participantProgressDto),
    ...unauthorized,
  },
});

const markReadRoute = createRoute({
  method: "put",
  path: `${BASE}/progress/{day}`,
  tags: TAGS,
  summary:
    "Marks a published day of the active edition as read, with the quiz answers if any.",
  middleware: participant(WRITE_LIMIT),
  request: { params: dayParams, ...json(markDayReadBody) },
  responses: {
    200: jsonResponse("The progress", participantProgressDto),
    400: problemResponse("The body is not valid"),
    404: problemResponse(
      "That day is not published in the active edition (day_not_available)",
    ),
    ...unauthorized,
  },
});

const requestCodeRoute = createRoute({
  method: "post",
  path: `${BASE}/email-code`,
  tags: TAGS,
  summary:
    "Sends a code to an email. Always 202 with the same body, whether or not the email is known.",
  middleware: participant(CODE_LIMIT),
  request: { params: churchParams, ...json(requestEmailCodeBody) },
  responses: {
    202: jsonResponse("Received", emailCodeAcceptedDto),
    400: problemResponse("The body is not valid"),
    429: problemResponse("Too many requests from that address"),
    ...unauthorized,
  },
});

const verifyCodeRoute = createRoute({
  method: "post",
  path: `${BASE}/email-code/verify`,
  tags: TAGS,
  summary:
    "Checks the code: attaches a new email to this participant, or signs this device in as the owner of a known one (with a new token).",
  middleware: participant(VERIFY_LIMIT),
  request: { params: churchParams, ...json(verifyEmailCodeBody) },
  responses: {
    200: jsonResponse("Verified", participantSessionDto),
    400: problemResponse(
      "The code is wrong, used, expired or out of attempts (invalid_code)",
    ),
    429: problemResponse("Too many requests from that address"),
    ...unauthorized,
  },
});

const googleRoute = createRoute({
  method: "post",
  path: `${BASE}/google`,
  tags: TAGS,
  summary:
    "Signs in with a Google ID token: attaches its verified email to this participant, or signs this device in as the owner of a known one (with a new token).",
  middleware: participant(GOOGLE_LIMIT),
  request: { params: churchParams, ...json(googleSignInBody) },
  responses: {
    200: jsonResponse("Signed in", participantSessionDto),
    400: problemResponse("The body is not valid"),
    401: problemResponse(
      "The token is not valid, or the site key or participant token is missing (google_token_invalid)",
    ),
    429: problemResponse("Too many requests from that address"),
    503: problemResponse(
      "Google sign-in is not configured (google_unavailable)",
    ),
  },
});

const pushKeyRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/challenge/push-public-key",
  tags: TAGS,
  summary: "The VAPID public key browsers subscribe with (D-64).",
  middleware: site,
  request: { params: churchParams },
  responses: {
    200: jsonResponse("The key", pushPublicKeyDto),
    401: problemResponse("The site key is missing or invalid"),
    503: problemResponse("Reminders are not configured (push_unavailable)"),
  },
});

const savePushRoute = createRoute({
  method: "put",
  path: `${BASE}/push-subscription`,
  tags: TAGS,
  summary: "Saves this browser's Web Push subscription and the reminder hour.",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams, ...json(savePushSubscriptionBody) },
  responses: {
    204: { description: "Saved" },
    400: problemResponse("The body is not valid"),
    ...unauthorized,
  },
});

const deletePushRoute = createRoute({
  method: "delete",
  path: `${BASE}/push-subscription`,
  tags: TAGS,
  summary: "Stops the reminders of this browser.",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams, ...json(deletePushSubscriptionBody) },
  responses: { 204: { description: "Removed" }, ...unauthorized },
});

export const challengeParticipantsPublicRoutes = createRouter()
  .openapi(createRouteDef, async (c) => {
    const session = await createParticipant(orgOf(c), c.req.valid("json"));
    return c.json(session, 201);
  })
  .openapi(meRoute, (c) =>
    c.json(toParticipantMe(participantOf(c).participant), 200),
  )
  .openapi(updateMeRoute, async (c) => {
    const me = await updateParticipant(
      participantOf(c).participant.id,
      c.req.valid("json"),
    );
    return c.json(me, 200);
  })
  .openapi(updatePreferencesRoute, async (c) => {
    const me = await updateParticipantPreferences(
      participantOf(c).participant.id,
      c.req.valid("json"),
    );
    return c.json(me, 200);
  })
  .openapi(rankingRoute, async (c) => {
    const caller = await findOptionalParticipant(c);
    const ranking = await getPublicChallengeRanking({
      organizationId: orgOf(c),
      participantId: caller?.id,
      week: c.req.valid("query").week,
      now: new Date(),
    });
    return c.json(ranking, 200);
  })
  .openapi(deleteMeRoute, async (c) => {
    await deleteParticipant({
      organizationId: orgOf(c),
      participantId: participantOf(c).participant.id,
      source: anonymousAuditSource(c.req.raw.headers, orgOf(c)),
    });
    return c.body(null, 204);
  })
  .openapi(progressRoute, async (c) => {
    const progress = await getParticipantProgress({
      organizationId: orgOf(c),
      participantId: participantOf(c).participant.id,
      locale: participantOf(c).participant.locale,
      now: new Date(),
    });
    return c.json(progress, 200);
  })
  .openapi(markReadRoute, async (c) => {
    const progress = await markDayRead({
      organizationId: orgOf(c),
      participantId: participantOf(c).participant.id,
      locale: participantOf(c).participant.locale,
      day: c.req.valid("param").day,
      body: c.req.valid("json"),
      now: new Date(),
    });
    return c.json(progress, 200);
  })
  .openapi(requestCodeRoute, async (c) => {
    await requestEmailCode({
      organizationId: orgOf(c),
      participant: participantOf(c).participant,
      body: c.req.valid("json"),
      now: new Date(),
    });
    return c.json({ accepted: true as const }, 202);
  })
  .openapi(verifyCodeRoute, async (c) => {
    const { participant: caller, token } = participantOf(c);
    const session = await verifyEmailCode({
      organizationId: orgOf(c),
      participant: caller,
      token,
      body: c.req.valid("json"),
      source: anonymousAuditSource(c.req.raw.headers, orgOf(c)),
      now: new Date(),
    });
    return c.json(session, 200);
  })
  .openapi(googleRoute, async (c) => {
    const { participant: caller, token } = participantOf(c);
    const session = await signInWithGoogle({
      organizationId: orgOf(c),
      participant: caller,
      token,
      body: c.req.valid("json"),
      source: anonymousAuditSource(c.req.raw.headers, orgOf(c)),
      now: new Date(),
    });
    return c.json(session, 200);
  })
  .openapi(pushKeyRoute, (c) => c.json(getPushPublicKey(), 200))
  .openapi(savePushRoute, async (c) => {
    await savePushSubscription(
      participantOf(c).participant.id,
      c.req.valid("json"),
    );
    return c.body(null, 204);
  })
  .openapi(deletePushRoute, async (c) => {
    await deletePushSubscription(
      participantOf(c).participant.id,
      c.req.valid("json").endpoint,
    );
    return c.body(null, 204);
  });

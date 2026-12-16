import {
  challengeDayParams,
  challengeReminderSettings,
  createParticipantBody,
  deletePushSubscriptionBody,
  emailCodeAcceptedDto,
  googleExchangeBody,
  googleExchangeDto,
  googleFinishBody,
  googleStartBody,
  googleStartDto,
  leaveQuizBody,
  markDayReadBody,
  participantMeDto,
  participantProgressDto,
  participantSessionDto,
  publicChallengeRankingDto,
  publicChallengeRankingQuery,
  pushPublicKeyDto,
  quizAttemptDto,
  quizAttemptParams,
  quizLeaveDto,
  requestEmailCodeBody,
  savePushSubscriptionBody,
  startQuizBody,
  submitQuizBody,
  updateParticipantBody,
  updateParticipantPreferencesBody,
  verifyEmailCodeBody,
} from "@ancla/contracts";
import { createRoute, z } from "@hono/zod-openapi";
import type { Context } from "hono";
import type { AppEnv } from "../../core/context";
import { createRouter } from "../../core/createApp";
import { getApiEnv } from "../../core/env";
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
  exchangeGoogleCode,
  finishGoogleSignIn,
  getParticipantProgress,
  getPublicChallengeRanking,
  getPushPublicKey,
  getQuizAttempt,
  getReminderSettings,
  markDayRead,
  recordQuizLeave,
  requestEmailCode,
  savePushSubscription,
  saveReminderSettings,
  startGoogleSignIn,
  startQuizAttempt,
  submitQuizAttempt,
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
    "Top 10 of the active edition (total, or one week; `scope=church` = only the caller's church). Names only for participants who opted in. With a valid participant token it adds the caller's own place.",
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

const attemptParams = churchParams.extend(quizAttemptParams.shape);

const quizStateRoute = createRoute({
  method: "get",
  path: `${BASE}/quiz/{day}`,
  tags: TAGS,
  summary:
    "The quiz of a day as this participant stands in it: not started, open (questions without answers) or submitted (result with explanations). Starts nothing.",
  middleware: participant(),
  request: { params: dayParams },
  responses: {
    200: jsonResponse("The quiz of the day", quizAttemptDto),
    404: problemResponse(
      "That day is not published in the active edition (day_not_available)",
    ),
    ...unauthorized,
  },
});

const quizStartRoute = createRoute({
  method: "post",
  path: `${BASE}/quiz/{day}/start`,
  tags: TAGS,
  summary:
    "Starts the quiz of a day (one attempt per day) or picks up the open one; once it is submitted it returns the result. The questions carry no correct answer.",
  middleware: participant(WRITE_LIMIT),
  request: { params: dayParams, ...json(startQuizBody) },
  responses: {
    200: jsonResponse("The attempt", quizAttemptDto),
    404: problemResponse(
      "The day is not published (day_not_available) or has no quiz (quiz_not_available)",
    ),
    ...unauthorized,
  },
});

const quizLeaveRoute = createRoute({
  method: "post",
  path: `${BASE}/quiz/{attemptId}/leave`,
  tags: TAGS,
  summary:
    "Records that the participant left the open quiz; each leave costs 7.5 points when graded.",
  middleware: participant(WRITE_LIMIT),
  request: { params: attemptParams, ...json(leaveQuizBody) },
  responses: {
    200: jsonResponse("The leaves so far", quizLeaveDto),
    404: problemResponse(
      "The attempt is not this participant's (attempt_not_found)",
    ),
    409: problemResponse("The quiz is already closed (attempt_closed)"),
    ...unauthorized,
  },
});

const quizSubmitRoute = createRoute({
  method: "post",
  path: `${BASE}/quiz/{attemptId}/submit`,
  tags: TAGS,
  summary:
    "Grades the quiz on the server and answers with the result, the correct answers and the explanations. Also marks the day as read.",
  middleware: participant(WRITE_LIMIT),
  request: { params: attemptParams, ...json(submitQuizBody) },
  responses: {
    200: jsonResponse("The graded quiz", quizAttemptDto),
    400: problemResponse("The answers do not fit the quiz"),
    404: problemResponse(
      "The attempt is not this participant's (attempt_not_found)",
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

const googleResponses = {
  400: problemResponse("The body is not valid"),
  401: problemResponse(
    "The sign-in is not valid, or the site key or participant token is missing (google_token_invalid)",
  ),
  429: problemResponse("Too many requests from that address"),
  503: problemResponse("Google sign-in is not configured (google_unavailable)"),
};

const googleStartRoute = createRoute({
  method: "post",
  path: `${BASE}/google/start`,
  tags: TAGS,
  summary:
    "Begins the server-side Google sign-in: the Google page to open, for this participant.",
  middleware: participant(GOOGLE_LIMIT),
  request: { params: churchParams, ...json(googleStartBody) },
  responses: {
    200: jsonResponse("The page to open", googleStartDto),
    ...googleResponses,
  },
});

const googleExchangeRoute = createRoute({
  method: "post",
  path: "/{churchSlug}/challenge/google/exchange",
  tags: TAGS,
  summary:
    "Trades what Google sent to the site's callback for a short-lived proof of the email. Needs no participant token: the browser that returns from Google may not be the one that started.",
  middleware: [...site, rateLimit(GOOGLE_LIMIT)],
  request: { params: churchParams, ...json(googleExchangeBody) },
  responses: {
    200: jsonResponse("Where to return, and the proof", googleExchangeDto),
    ...googleResponses,
  },
});

const googleFinishRoute = createRoute({
  method: "post",
  path: `${BASE}/google/finish`,
  tags: TAGS,
  summary:
    "Ends the Google sign-in: attaches the proven email to this participant, or signs this device in as the owner of a known one (with a new token).",
  middleware: participant(GOOGLE_LIMIT),
  request: { params: churchParams, ...json(googleFinishBody) },
  responses: {
    200: jsonResponse("Signed in", participantSessionDto),
    ...googleResponses,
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
  summary: "Saves this browser's Web Push subscription.",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams, ...json(savePushSubscriptionBody) },
  responses: {
    204: { description: "Saved" },
    400: problemResponse("The body is not valid"),
    ...unauthorized,
  },
});

const getRemindersRoute = createRoute({
  method: "get",
  path: `${BASE}/reminders`,
  tags: TAGS,
  summary: "The reminders and the release notice of this participant.",
  middleware: participant(),
  request: { params: churchParams },
  responses: {
    200: jsonResponse("The reminders", challengeReminderSettings),
    ...unauthorized,
  },
});

const saveRemindersRoute = createRoute({
  method: "put",
  path: `${BASE}/reminders`,
  tags: TAGS,
  summary:
    "Replaces up to three daily reminders (hour, minutes, own switch) and the release notice.",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams, ...json(challengeReminderSettings) },
  responses: {
    200: jsonResponse("Saved", challengeReminderSettings),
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
      scope: getApiEnv().CHALLENGE_CHURCHES_ENABLED
        ? c.req.valid("query").scope
        : undefined,
      churchId: caller?.churchId,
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
  .openapi(quizStateRoute, async (c) => {
    const quiz = await getQuizAttempt({
      organizationId: orgOf(c),
      participantId: participantOf(c).participant.id,
      locale: participantOf(c).participant.locale,
      day: c.req.valid("param").day,
      now: new Date(),
    });
    return c.json(quiz, 200);
  })
  .openapi(quizStartRoute, async (c) => {
    const quiz = await startQuizAttempt({
      organizationId: orgOf(c),
      participantId: participantOf(c).participant.id,
      locale: participantOf(c).participant.locale,
      day: c.req.valid("param").day,
      now: new Date(),
      supportsOpenQuestions: c.req.valid("json").openQuestions === true,
    });
    return c.json(quiz, 200);
  })
  .openapi(quizLeaveRoute, async (c) => {
    const leaves = await recordQuizLeave({
      participantId: participantOf(c).participant.id,
      attemptId: c.req.valid("param").attemptId,
      now: new Date(),
    });
    return c.json(leaves, 200);
  })
  .openapi(quizSubmitRoute, async (c) => {
    const quiz = await submitQuizAttempt({
      organizationId: orgOf(c),
      participantId: participantOf(c).participant.id,
      attemptId: c.req.valid("param").attemptId,
      body: c.req.valid("json"),
      now: new Date(),
    });
    return c.json(quiz, 200);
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
  .openapi(googleStartRoute, async (c) => {
    const start = await startGoogleSignIn({
      organizationId: orgOf(c),
      participant: participantOf(c).participant,
      body: c.req.valid("json"),
      now: new Date(),
    });
    return c.json(start, 200);
  })
  .openapi(googleExchangeRoute, async (c) => {
    const exchange = await exchangeGoogleCode({
      organizationId: orgOf(c),
      body: c.req.valid("json"),
      now: new Date(),
    });
    return c.json(exchange, 200);
  })
  .openapi(googleFinishRoute, async (c) => {
    const { participant: caller, token } = participantOf(c);
    const session = await finishGoogleSignIn({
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
  .openapi(getRemindersRoute, async (c) =>
    c.json(await getReminderSettings(participantOf(c).participant.id), 200),
  )
  .openapi(saveRemindersRoute, async (c) =>
    c.json(
      await saveReminderSettings(
        participantOf(c).participant.id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(deletePushRoute, async (c) => {
    await deletePushSubscription(
      participantOf(c).participant.id,
      c.req.valid("json").endpoint,
    );
    return c.body(null, 204);
  });

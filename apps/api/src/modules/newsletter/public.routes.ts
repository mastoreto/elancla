import {
  newsletterEmptyDto,
  newsletterSubscribeAcceptedDto,
  newsletterTokenBody,
  subscribeNewsletterBody,
} from "@ancla/contracts";
import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../../core/createApp";
import { rateLimit } from "../../core/http";
import { jsonResponse, problemResponse } from "../../core/openapi";
import { requireMainSiteKey } from "../public/guards";
import {
  confirmNewsletter,
  subscribeNewsletter,
  unsubscribeNewsletter,
} from "./useCases";

const churchParams = z.object({ churchSlug: z.string() });

/** One bucket per forwarded visitor address; the web forwards the visitor's, not its own. */
const SUBSCRIBE_RATE_LIMIT = {
  name: "newsletter-subscribe",
  max: 5,
  windowSeconds: 600,
};

const subscribeRoute = createRoute({
  method: "post",
  path: "/{churchSlug}/newsletter/subscribe",
  tags: ["newsletter"],
  summary:
    "Asks to join the newsletter. Always 202 with the same body, whether or not the email was already known: a confirmation email goes out only when it applies, and nothing is sent to anyone until they confirm.",
  middleware: [requireMainSiteKey, rateLimit(SUBSCRIBE_RATE_LIMIT)],
  request: {
    params: churchParams,
    body: {
      required: true,
      content: { "application/json": { schema: subscribeNewsletterBody } },
    },
  },
  responses: {
    202: jsonResponse("Received", newsletterSubscribeAcceptedDto),
    400: problemResponse("The body is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    409: problemResponse(
      "The newsletter section is off or the church has no public address (newsletter_unavailable)",
    ),
    429: problemResponse("Too many requests from that address"),
  },
});

const confirmRoute = createRoute({
  method: "post",
  path: "/{churchSlug}/newsletter/confirm",
  tags: ["newsletter"],
  summary:
    "Confirms the subscription with the token of the email (the real opt-in). Answers with no data.",
  middleware: [requireMainSiteKey],
  request: {
    params: churchParams,
    body: {
      required: true,
      content: { "application/json": { schema: newsletterTokenBody } },
    },
  },
  responses: {
    200: jsonResponse("Confirmed", newsletterEmptyDto),
    400: problemResponse("The body is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    410: problemResponse(
      "The token is invented, altered or expired (invalid_token)",
    ),
  },
});

const unsubscribeRoute = createRoute({
  method: "post",
  path: "/{churchSlug}/newsletter/unsubscribe",
  tags: ["newsletter"],
  summary:
    "Unsubscribes with the token of any email (one click, no session). Idempotent. Answers with no data, never the email.",
  middleware: [requireMainSiteKey],
  request: {
    params: churchParams,
    body: {
      required: true,
      content: { "application/json": { schema: newsletterTokenBody } },
    },
  },
  responses: {
    200: jsonResponse("Unsubscribed", newsletterEmptyDto),
    400: problemResponse("The body is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    410: problemResponse(
      "The token is invented, altered or of someone who is gone (invalid_token)",
    ),
  },
});

export const newsletterPublicRoutes = createRouter()
  .openapi(subscribeRoute, async (c) => {
    await subscribeNewsletter({
      organizationId: c.get("ctx").organizationId as string,
      body: c.req.valid("json"),
      headers: c.req.raw.headers,
    });
    return c.json({ accepted: true as const }, 202);
  })
  .openapi(confirmRoute, async (c) => {
    await confirmNewsletter({
      organizationId: c.get("ctx").organizationId as string,
      token: c.req.valid("json").token,
      headers: c.req.raw.headers,
    });
    return c.json({}, 200);
  })
  .openapi(unsubscribeRoute, async (c) => {
    await unsubscribeNewsletter({
      organizationId: c.get("ctx").organizationId as string,
      token: c.req.valid("json").token,
      headers: c.req.raw.headers,
    });
    return c.json({}, 200);
  });

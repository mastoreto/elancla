import {
  previewAccessBody,
  previewAccessDto,
  previewTokenBody,
  publicAnnouncementsDto,
  publicAnnouncementsQuery,
  publicBlogIndexDto,
  publicBlogQuery,
  publicCalendarDto,
  publicCalendarQuery,
  publicChallengeDto,
  publicChallengeQuery,
  publicDevotionalDto,
  publicDevotionalQuery,
  publicLiveDto,
  publicLocaleQuery,
  publicMinistriesDto,
  publicMinistriesQuery,
  publicMinistryDto,
  publicMinistryQuery,
  publicPageDto,
  publicPageListDto,
  publicPageQuery,
  publicPeopleQuery,
  publicPersonDto,
  publicPodcastIndexDto,
  publicPodcastQuery,
  publicPodcastShowDto,
  publicPostDto,
  publicSermonDto,
  publicSermonIndexDto,
  publicSermonQuery,
  publicSiteSettingsDto,
  publicVisitDto,
  recordPostViewBody,
} from "@ancla/contracts";
import { createRoute, z } from "@hono/zod-openapi";
import { allowPublic } from "../../core/authz";
import { createRouter } from "../../core/createApp";
import { ForbiddenError } from "../../core/errors";
import { rateLimit } from "../../core/http";
import {
  jsonResponse,
  problemResponse,
  publicOpenApiConfig,
} from "../../core/openapi";
import { newsletterPublicRoutes } from "../newsletter";
import { requireChallengeSiteKey, requireMainSiteKey } from "./guards";
import {
  checkMaintenancePreview,
  getPublicAnnouncements,
  getPublicBlogIndex,
  getPublicCalendar,
  getPublicChallenge,
  getPublicDevotional,
  getPublicLive,
  getPublicMinistries,
  getPublicMinistry,
  getPublicPage,
  getPublicPages,
  getPublicPeople,
  getPublicPodcastShow,
  getPublicPodcasts,
  getPublicPost,
  getPublicSermon,
  getPublicSermonIndex,
  getPublicSiteSettings,
  getPublicVisit,
  grantMaintenancePreview,
  recordPublicPostView,
} from "./useCases";

/** Content is public by nature: the CDN may keep it a minute and serve it stale for five more. */
export const PUBLIC_CACHE_CONTROL =
  "public, s-maxage=60, stale-while-revalidate=300";

/**
 * The live status moves faster than content: the CDN keeps it a minute (as the API does in
 * memory) and may serve it stale only for half of that.
 */
export const PUBLIC_LIVE_CACHE_CONTROL =
  "public, s-maxage=60, stale-while-revalidate=30";

/**
 * When the platform could not answer the status is "not live" as a guess: the CDN keeps it as
 * long as the API does in memory (15 seconds) and never serves it stale.
 */
export const PUBLIC_LIVE_DEGRADED_CACHE_CONTROL = "public, s-maxage=15";

const churchParams = z.object({ churchSlug: z.string() });

const settingsRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/settings",
  tags: ["settings"],
  summary: "The site settings of a church, in the requested language.",
  middleware: [requireMainSiteKey],
  request: { params: churchParams, query: publicLocaleQuery },
  responses: {
    200: jsonResponse("The site settings", publicSiteSettingsDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("The church has no site settings"),
  },
});

const peopleRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/people",
  tags: ["people"],
  summary:
    "The people shown in a context (`team`, `preacher`...), in the requested language.",
  middleware: [requireMainSiteKey],
  request: { params: churchParams, query: publicPeopleQuery },
  responses: {
    200: jsonResponse(
      "The visible people of the context",
      z.array(publicPersonDto),
    ),
    400: problemResponse(
      "The context is missing or not valid, or the locale is not valid",
    ),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("The church was not found"),
  },
});

const visitRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/visit",
  tags: ["visit"],
  summary:
    "The directions and FAQ of the visit page, in the requested language.",
  middleware: [requireMainSiteKey],
  request: { params: churchParams, query: publicLocaleQuery },
  responses: {
    200: jsonResponse("The visit page content", publicVisitDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("The church was not found"),
  },
});

const pagesRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/pages",
  tags: ["pages"],
  summary:
    "The published simple pages (title and slug), in the requested language.",
  middleware: [requireMainSiteKey],
  request: { params: churchParams, query: publicPageQuery },
  responses: {
    200: jsonResponse("The published pages, by title", publicPageListDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("The church was not found"),
  },
});

const pageRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/pages/{slug}",
  tags: ["pages"],
  summary:
    "A published simple page by its slug (in any of its languages), in the requested language.",
  middleware: [requireMainSiteKey],
  request: {
    params: churchParams.extend({ slug: z.string() }),
    query: publicPageQuery,
  },
  responses: {
    200: jsonResponse("The page", publicPageDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("There is no published page with that slug"),
  },
});

const ministriesRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/ministries",
  tags: ["ministries"],
  summary:
    "The ministries with a published profile and the ordered landing mosaic, in the requested language.",
  middleware: [requireMainSiteKey],
  request: { params: churchParams, query: publicMinistriesQuery },
  responses: {
    200: jsonResponse(
      "The visible ministries and the mosaic",
      publicMinistriesDto,
    ),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("The church was not found"),
  },
});

const ministryRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/ministries/{slug}",
  tags: ["ministries"],
  summary:
    "A ministry with a published profile and a page of its own, by its slug (in any of its languages), in the requested language.",
  middleware: [requireMainSiteKey],
  request: {
    params: churchParams.extend({ slug: z.string() }),
    query: publicMinistryQuery,
  },
  responses: {
    200: jsonResponse("The ministry", publicMinistryDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("There is no visible ministry with that slug"),
  },
});

const postsRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/posts",
  tags: ["blog"],
  summary:
    "The blog index: visible posts, featured, categories, series, archive, most read and tags.",
  middleware: [requireMainSiteKey],
  request: { params: churchParams, query: publicBlogQuery },
  responses: {
    200: jsonResponse("The blog index", publicBlogIndexDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("The church was not found"),
  },
});

const postRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/posts/{slug}",
  tags: ["blog"],
  summary:
    "A visible post by its slug (in any of its languages), in the requested language.",
  middleware: [requireMainSiteKey],
  request: {
    params: churchParams.extend({ slug: z.string() }),
    query: publicBlogQuery,
  },
  responses: {
    200: jsonResponse("The post", publicPostDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("There is no visible post with that slug"),
  },
});

const calendarRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/calendar",
  tags: ["calendar"],
  summary:
    "The calendar of a year (the current one by default): weekly activities, schedule exceptions and, when the year is published, its public events.",
  middleware: [requireMainSiteKey],
  request: { params: churchParams, query: publicCalendarQuery },
  responses: {
    200: jsonResponse("The calendar", publicCalendarDto),
    400: problemResponse("The locale or the year is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("The church was not found"),
  },
});

const sermonsRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/sermons",
  tags: ["sermons"],
  summary:
    "The sermons index: published sermons, featured, series, preachers and cited books.",
  middleware: [requireMainSiteKey],
  request: { params: churchParams, query: publicSermonQuery },
  responses: {
    200: jsonResponse("The sermons index", publicSermonIndexDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("The church was not found"),
  },
});

const sermonRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/sermons/{slug}",
  tags: ["sermons"],
  summary:
    "A published sermon by its slug (in any of its languages), in the requested language.",
  middleware: [requireMainSiteKey],
  request: {
    params: churchParams.extend({ slug: z.string() }),
    query: publicSermonQuery,
  },
  responses: {
    200: jsonResponse("The sermon", publicSermonDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("There is no published sermon with that slug"),
  },
});

const podcastsRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/podcasts",
  tags: ["podcasts"],
  summary:
    "The podcasts index: the shows with at least one published episode, in the order set in the CRM.",
  middleware: [requireMainSiteKey],
  request: { params: churchParams, query: publicPodcastQuery },
  responses: {
    200: jsonResponse("The podcasts index", publicPodcastIndexDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("The church was not found"),
  },
});

const podcastShowRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/podcasts/{slug}",
  tags: ["podcasts"],
  summary:
    "A show by its slug (in any of its languages) with its published episodes and their links per platform, in the requested language.",
  middleware: [requireMainSiteKey],
  request: {
    params: churchParams.extend({ slug: z.string() }),
    query: publicPodcastQuery,
  },
  responses: {
    200: jsonResponse("The show", publicPodcastShowDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse(
      "There is no show with published episodes with that slug",
    ),
  },
});

const liveRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/live",
  tags: ["sermons"],
  summary:
    "Whether the church's channel is streaming right now. Always 200: not live when there is no channel or no platform key, and also when the video platform cannot answer (then cached for 15 seconds instead of 60).",
  middleware: [requireMainSiteKey],
  request: { params: churchParams },
  responses: {
    200: jsonResponse("The live status", publicLiveDto),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
  },
});

const announcementsRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/announcements",
  tags: ["announcements"],
  summary:
    "The announcements to show in a modal now: published and within their period, by priority (at most five), in the requested language. Cached like the live status: one that ended stops showing within about 90 seconds.",
  middleware: [requireMainSiteKey],
  request: { params: churchParams, query: publicAnnouncementsQuery },
  responses: {
    200: jsonResponse("The current announcements", publicAnnouncementsDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    404: problemResponse("The church was not found"),
  },
});

const challengeRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/challenge",
  tags: ["challenge"],
  summary:
    "The summer challenge site (D-61): the active edition (null when there is none) and its published devotionals, scheduled ones as `next`. Only a key of the challenge site reads it.",
  middleware: [requireChallengeSiteKey],
  request: { params: churchParams, query: publicChallengeQuery },
  responses: {
    200: jsonResponse("The challenge", publicChallengeDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid, not for this church or not of the challenge site",
    ),
    404: problemResponse("The church was not found"),
  },
});

const devotionalRoute = createRoute({
  method: "get",
  path: "/{churchSlug}/challenge/devotionals/{slug}",
  tags: ["challenge"],
  summary:
    "A visible devotional of the active edition by its slug (in any of its languages), in the requested language.",
  middleware: [requireChallengeSiteKey],
  request: {
    params: churchParams.extend({ slug: z.string() }),
    query: publicDevotionalQuery,
  },
  responses: {
    200: jsonResponse("The devotional", publicDevotionalDto),
    400: problemResponse("The locale is not valid"),
    401: problemResponse(
      "The site key is missing, invalid, not for this church or not of the challenge site",
    ),
    404: problemResponse("There is no visible devotional with that slug"),
  },
});

/** One bucket per forwarded visitor address; the web forwards the visitor's, not its own. */
const POST_VIEWS_RATE_LIMIT = {
  name: "post-views",
  max: 30,
  windowSeconds: 60,
};

const postViewRoute = createRoute({
  method: "post",
  path: "/{churchSlug}/posts/{slug}/views",
  tags: ["blog"],
  summary:
    "Counts an anonymous view of a post. Always 204: it does not say whether it counted.",
  middleware: [requireMainSiteKey, rateLimit(POST_VIEWS_RATE_LIMIT)],
  request: {
    params: churchParams.extend({ slug: z.string() }),
    body: {
      required: true,
      content: { "application/json": { schema: recordPostViewBody } },
    },
  },
  responses: {
    204: { description: "Received (counted or not)" },
    400: problemResponse("The body is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    429: problemResponse("Too many requests from that address"),
  },
});

/** Few tries per forwarded visitor address: the key is guessable only one slow attempt at a time. */
const PREVIEW_ACCESS_RATE_LIMIT = {
  name: "preview-access",
  max: 10,
  windowSeconds: 300,
};

const previewAccessRoute = createRoute({
  method: "post",
  path: "/{churchSlug}/preview-access",
  tags: ["site"],
  summary:
    "Trades the maintenance preview key for a token that lets the site be seen during maintenance.",
  middleware: [requireMainSiteKey, rateLimit(PREVIEW_ACCESS_RATE_LIMIT)],
  request: {
    params: churchParams,
    body: {
      required: true,
      content: { "application/json": { schema: previewAccessBody } },
    },
  },
  responses: {
    200: jsonResponse("The key is right", previewAccessDto),
    400: problemResponse("The body is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    403: problemResponse("The key is wrong, or no key is set"),
    429: problemResponse("Too many tries from that address"),
  },
});

const previewTokenRoute = createRoute({
  method: "post",
  path: "/{churchSlug}/preview-access/check",
  tags: ["site"],
  summary: "Says whether a maintenance preview token still holds.",
  middleware: [requireMainSiteKey],
  request: {
    params: churchParams,
    body: {
      required: true,
      content: { "application/json": { schema: previewTokenBody } },
    },
  },
  responses: {
    204: { description: "The token holds" },
    400: problemResponse("The body is not valid"),
    401: problemResponse(
      "The site key is missing, invalid or not for this church",
    ),
    403: problemResponse("The token does not hold (the key changed)"),
  },
});

export const publicRoutes = createRouter()
  .openapi(settingsRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const settings = await getPublicSiteSettings(
      organizationId as string,
      c.req.valid("query").locale,
    );
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(settings, 200);
  })
  .openapi(peopleRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const { context, locale } = c.req.valid("query");
    const people = await getPublicPeople({
      organizationId: organizationId as string,
      context,
      requestedLocale: locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(people, 200);
  })
  .openapi(visitRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const visit = await getPublicVisit({
      organizationId: organizationId as string,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(visit, 200);
  })
  .openapi(pagesRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const pages = await getPublicPages({
      organizationId: organizationId as string,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(pages, 200);
  })
  .openapi(pageRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const page = await getPublicPage({
      organizationId: organizationId as string,
      slug: c.req.valid("param").slug,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(page, 200);
  })
  .openapi(ministriesRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const ministries = await getPublicMinistries({
      organizationId: organizationId as string,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(ministries, 200);
  })
  .openapi(ministryRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const ministry = await getPublicMinistry({
      organizationId: organizationId as string,
      slug: c.req.valid("param").slug,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(ministry, 200);
  })
  .openapi(postsRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const index = await getPublicBlogIndex({
      organizationId: organizationId as string,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(index, 200);
  })
  .openapi(postRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const post = await getPublicPost({
      organizationId: organizationId as string,
      slug: c.req.valid("param").slug,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(post, 200);
  })
  .openapi(calendarRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const { locale, year } = c.req.valid("query");
    const calendar = await getPublicCalendar({
      organizationId: organizationId as string,
      requestedLocale: locale,
      year,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(calendar, 200);
  })
  .openapi(sermonsRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const index = await getPublicSermonIndex({
      organizationId: organizationId as string,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(index, 200);
  })
  .openapi(sermonRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const sermon = await getPublicSermon({
      organizationId: organizationId as string,
      slug: c.req.valid("param").slug,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(sermon, 200);
  })
  .openapi(podcastsRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const index = await getPublicPodcasts({
      organizationId: organizationId as string,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(index, 200);
  })
  .openapi(podcastShowRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const show = await getPublicPodcastShow({
      organizationId: organizationId as string,
      slug: c.req.valid("param").slug,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(show, 200);
  })
  .openapi(liveRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const { live, degraded } = await getPublicLive(organizationId as string);
    c.header(
      "Cache-Control",
      degraded ? PUBLIC_LIVE_DEGRADED_CACHE_CONTROL : PUBLIC_LIVE_CACHE_CONTROL,
    );
    return c.json(live, 200);
  })
  .openapi(announcementsRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const announcements = await getPublicAnnouncements({
      organizationId: organizationId as string,
      requestedLocale: c.req.valid("query").locale,
    });
    c.header("Cache-Control", PUBLIC_LIVE_CACHE_CONTROL);
    return c.json(announcements, 200);
  })
  .openapi(postViewRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    await recordPublicPostView({
      organizationId: organizationId as string,
      slug: c.req.valid("param").slug,
      visitor: c.req.valid("json"),
    });
    return c.body(null, 204);
  })
  .openapi(previewAccessRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const token = await grantMaintenancePreview(
      organizationId as string,
      c.req.valid("json").key,
    );
    if (!token) throw new ForbiddenError("The preview key is not valid");
    c.header("Cache-Control", "no-store");
    return c.json({ token }, 200);
  })
  .openapi(previewTokenRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const holds = await checkMaintenancePreview(
      organizationId as string,
      c.req.valid("json").token,
    );
    if (!holds) throw new ForbiddenError("The preview token is not valid");
    return c.body(null, 204);
  })
  .openapi(challengeRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const challenge = await getPublicChallenge(
      organizationId as string,
      c.req.valid("query").locale,
    );
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(challenge, 200);
  })
  .openapi(devotionalRoute, async (c) => {
    const { organizationId } = c.get("ctx");
    const devotional = await getPublicDevotional(
      organizationId as string,
      c.req.valid("param").slug,
      c.req.valid("query").locale,
      { hideQuiz: c.req.valid("query").grading === "server" },
    );
    c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
    return c.json(devotional, 200);
  })
  .route("/", newsletterPublicRoutes);

// The document describes only these routes (this router's registry), never the private ones.
publicRoutes.get("/openapi.json", allowPublic, (c) => {
  c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
  return c.json(publicRoutes.getOpenAPI31Document(publicOpenApiConfig));
});

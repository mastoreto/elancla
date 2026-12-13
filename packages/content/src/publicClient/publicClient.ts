import {
  type PersonContext,
  type PublicAnnouncementsDto,
  type PublicBlogIndexDto,
  type PublicCalendarDto,
  type PublicChallengeDto,
  type PublicDevotionalDto,
  type PublicLiveDto,
  type PublicMinistriesDto,
  type PublicMinistryDto,
  type PublicPageDto,
  type PublicPageSummaryDto,
  type PublicPersonDto,
  type PublicPodcastIndexDto,
  type PublicPodcastShowDto,
  type PublicPostDto,
  type PublicSermonDto,
  type PublicSermonIndexDto,
  type PublicSiteSettingsDto,
  type PublicVisitDto,
  previewAccessDto,
  publicAnnouncementsDto,
  publicBlogIndexDto,
  publicCalendarDto,
  publicChallengeDto,
  publicDevotionalDto,
  publicLiveDto,
  publicMinistriesDto,
  publicMinistryDto,
  publicPageDto,
  publicPageListDto,
  publicPersonDto,
  publicPodcastIndexDto,
  publicPodcastShowDto,
  publicPostDto,
  publicSermonDto,
  publicSermonIndexDto,
  publicSiteSettingsDto,
  publicVisitDto,
  type RecordPostViewBody,
  type SubscribeNewsletterBody,
} from "@ancla/contracts";

const DEFAULT_TIMEOUT_MS = 2000;
/** A GET that timed out or failed on the network is tried once more with this many times the time. */
const RETRY_TIMEOUT_FACTOR = 3;

export interface PublicClientOptions {
  /** Origin of the API, e.g. `https://crm.example.org` (the `/api` prefix is added here). */
  baseUrl: string;
  /** The site key: `sk_<keyId>_<secret>`. Server side only, never shipped to the browser. */
  apiKey: string;
  churchSlug: string;
  /** Injectable for tests. */
  fetch?: typeof globalThis.fetch;
  timeoutMs?: number;
}

export interface PublicClient {
  /** Site settings in `locale` (the church default when omitted or not enabled). */
  getSettings(locale?: string): Promise<PublicSiteSettingsDto>;
  /** People visible in `context`, already ordered by the API, with bio and title in `locale`. */
  getPeople(context: PersonContext, locale: string): Promise<PublicPersonDto[]>;
  /** Visit page directions and editable FAQ, resolved by the API in `locale` with fallback. */
  getVisit(locale: string): Promise<PublicVisitDto>;
  /** Published simple pages (title and slug) in `locale`, for the footer, sitemap and llms.txt. */
  getPages(locale: string): Promise<PublicPageSummaryDto[]>;
  /** One simple page by the slug of any of its languages; `null` when it does not exist or is paused. */
  getPage(slug: string, locale: string): Promise<PublicPageDto | null>;
  /** The blog index (visible posts, featured, categories, series, archive...) in `locale`. */
  getPosts(locale: string): Promise<PublicBlogIndexDto>;
  /** One visible post by the slug of any of its languages; `null` when there is none. */
  getPost(slug: string, locale: string): Promise<PublicPostDto | null>;
  /** The visible ministries and the ordered landing mosaic in `locale`. */
  getMinistries(locale: string): Promise<PublicMinistriesDto>;
  /** One visible ministry by the slug of any of its languages; `null` when there is none. */
  getMinistry(slug: string, locale: string): Promise<PublicMinistryDto | null>;
  /** One calendar year (the current one in the church time zone when omitted) in `locale`. */
  getCalendar(locale: string, year?: number): Promise<PublicCalendarDto>;
  /** The sermons index (sermons, featured, series, preachers, books) in `locale`. */
  getSermons(locale: string): Promise<PublicSermonIndexDto>;
  /** One sermon by the slug of any of its languages; `null` when there is none. */
  getSermon(slug: string, locale: string): Promise<PublicSermonDto | null>;
  /** Whether the channel is streaming right now. */
  getLive(): Promise<PublicLiveDto>;
  /** The podcast shows with at least one live episode, in `locale`. */
  getPodcasts(locale: string): Promise<PublicPodcastIndexDto>;
  /** One show by the slug of any of its languages, with its live episodes; `null` when there is none. */
  getPodcastShow(
    slug: string,
    locale: string,
  ): Promise<PublicPodcastShowDto | null>;
  /** The announcements live and current right now, most important first, in `locale`. */
  getAnnouncements(locale: string): Promise<PublicAnnouncementsDto>;
  /**
   * Counts an anonymous view. `visitor.ip` is also sent as `x-forwarded-for`: the API rate limits
   * per forwarded address, so without it every visitor of the site would share one bucket.
   */
  recordPostView(slug: string, visitor: RecordPostViewBody): Promise<void>;
  /**
   * Asks to join the newsletter. The API answers 202 whether or not the email was known, so a
   * resolved promise says nothing about the address. Rejects with `PublicApiError` (409: the
   * section is off, 429: too many requests from `body.ip`). `body.ip` is forwarded like in
   * `recordPostView`.
   */
  /** The summer challenge home (D-61): only a challenge-site key reads it. */
  getChallenge(locale: string): Promise<PublicChallengeDto>;
  /** A visible devotional of the active edition; `null` when it does not exist (404). */
  getDevotional(
    slug: string,
    locale: string,
  ): Promise<PublicDevotionalDto | null>;
  subscribeNewsletter(body: SubscribeNewsletterBody): Promise<void>;
  /** Confirms the subscription with the token of the email; rejects with status 410 when it is not valid. */
  confirmNewsletter(token: string): Promise<void>;
  /** Unsubscribes with the token of any email (idempotent); rejects with status 410 when it is not valid. */
  unsubscribeNewsletter(token: string): Promise<void>;
  /**
   * Trades the maintenance preview key for a token; rejects with status 403 when the key is wrong
   * and 429 after too many tries from `visitorIp` (forwarded like in `recordPostView`).
   */
  grantPreviewAccess(key: string, visitorIp: string): Promise<string>;
  /** Resolves when the preview token still holds; rejects with status 403 when it does not. */
  checkPreviewAccess(token: string): Promise<void>;
}

// What `fetch` accepts as a header value, and what an address looks like: anything else is not
// forwarded (the body still carries it for the hash).
const FORWARDABLE_ADDRESS = /^[0-9a-fA-F:.]{1,64}$/;

/** The API answered with something other than success, or not with what the contract says. */
export class PublicApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = "PublicApiError";
  }
}

/**
 * Client of the public content API (`/api/public/v1/:churchSlug/...`). Every response is parsed
 * with the shared contract at the border, so a drifting API fails here, not deep in a page.
 * Each phase adds its endpoint (posts, events, ministries...) next to `getSettings`.
 */
export function createPublicClient(options: PublicClientOptions): PublicClient {
  const {
    apiKey,
    churchSlug,
    fetch: fetchImplementation = globalThis.fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;
  const baseUrl = options.baseUrl.replace(/\/+$/, "");

  /** `null` for a 404 only when the caller asks: for a page by slug it means "does not exist". */
  async function getJson(
    path: string,
    options?: { nullOn404: true },
  ): Promise<unknown> {
    const request = (timeout: number) =>
      fetchImplementation(
        `${baseUrl}/api/public/v1/${encodeURIComponent(churchSlug)}${path}`,
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(timeout),
        },
      );
    // A cold API can take longer than the first wait: a GET is safe to try once more, with more
    // time. An HTTP error is an answer, so it is not retried.
    const response = await request(timeoutMs).catch(() =>
      request(timeoutMs * RETRY_TIMEOUT_FACTOR),
    );
    if (options?.nullOn404 && response.status === 404) return null;
    if (!response.ok) {
      throw new PublicApiError(
        `Public API answered ${response.status}`,
        response.status,
      );
    }
    return response.json();
  }

  /** POST of a JSON body; `visitorIp` (when it looks like an address) goes out as `X-Forwarded-For`. */
  async function postJson(
    path: string,
    body: unknown,
    visitorIp?: string,
  ): Promise<Response> {
    const response = await fetchImplementation(
      `${baseUrl}/api/public/v1/${encodeURIComponent(churchSlug)}${path}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          ...(visitorIp && FORWARDABLE_ADDRESS.test(visitorIp)
            ? { "X-Forwarded-For": visitorIp }
            : {}),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      },
    );
    if (!response.ok) {
      throw new PublicApiError(
        `Public API answered ${response.status}`,
        response.status,
      );
    }
    return response;
  }

  async function postView(
    slug: string,
    visitor: RecordPostViewBody,
  ): Promise<void> {
    await postJson(
      `/posts/${encodeURIComponent(slug)}/views`,
      { ip: visitor.ip, userAgent: visitor.userAgent },
      visitor.ip,
    );
  }

  return {
    async getSettings(locale) {
      const query = locale ? `?locale=${encodeURIComponent(locale)}` : "";
      const parsed = publicSiteSettingsDto.safeParse(
        await getJson(`/settings${query}`),
      );
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API settings do not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getPeople(context, locale) {
      const query = `?context=${encodeURIComponent(context)}&locale=${encodeURIComponent(locale)}`;
      const body = await getJson(`/people${query}`);
      const parsed = Array.isArray(body)
        ? body.map((item) => publicPersonDto.safeParse(item))
        : [];
      if (!Array.isArray(body) || parsed.some((result) => !result.success)) {
        throw new PublicApiError(
          "Public API people do not match the contract",
          null,
        );
      }
      return parsed.flatMap((result) => (result.success ? [result.data] : []));
    },
    async getVisit(locale) {
      const parsed = publicVisitDto.safeParse(
        await getJson(`/visit?locale=${encodeURIComponent(locale)}`),
      );
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API visit does not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getPages(locale) {
      const parsed = publicPageListDto.safeParse(
        await getJson(`/pages?locale=${encodeURIComponent(locale)}`),
      );
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API pages do not match the contract",
          null,
        );
      }
      return parsed.data.items;
    },
    async getPage(slug, locale) {
      const body = await getJson(
        `/pages/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
        { nullOn404: true },
      );
      if (body === null) return null;
      const parsed = publicPageDto.safeParse(body);
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API page does not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getPosts(locale) {
      const parsed = publicBlogIndexDto.safeParse(
        await getJson(`/posts?locale=${encodeURIComponent(locale)}`),
      );
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API posts do not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getPost(slug, locale) {
      const body = await getJson(
        `/posts/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
        { nullOn404: true },
      );
      if (body === null) return null;
      const parsed = publicPostDto.safeParse(body);
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API post does not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getMinistries(locale) {
      const parsed = publicMinistriesDto.safeParse(
        await getJson(`/ministries?locale=${encodeURIComponent(locale)}`),
      );
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API ministries do not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getMinistry(slug, locale) {
      const body = await getJson(
        `/ministries/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
        { nullOn404: true },
      );
      if (body === null) return null;
      const parsed = publicMinistryDto.safeParse(body);
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API ministry does not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getCalendar(locale, year) {
      const yearQuery = year === undefined ? "" : `&year=${year}`;
      const parsed = publicCalendarDto.safeParse(
        await getJson(
          `/calendar?locale=${encodeURIComponent(locale)}${yearQuery}`,
        ),
      );
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API calendar does not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getSermons(locale) {
      const parsed = publicSermonIndexDto.safeParse(
        await getJson(`/sermons?locale=${encodeURIComponent(locale)}`),
      );
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API sermons do not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getSermon(slug, locale) {
      const body = await getJson(
        `/sermons/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
        { nullOn404: true },
      );
      if (body === null) return null;
      const parsed = publicSermonDto.safeParse(body);
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API sermon does not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getLive() {
      const parsed = publicLiveDto.safeParse(await getJson("/live"));
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API live status does not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getPodcasts(locale) {
      const parsed = publicPodcastIndexDto.safeParse(
        await getJson(`/podcasts?locale=${encodeURIComponent(locale)}`),
      );
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API podcasts do not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getPodcastShow(slug, locale) {
      const body = await getJson(
        `/podcasts/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
        { nullOn404: true },
      );
      if (body === null) return null;
      const parsed = publicPodcastShowDto.safeParse(body);
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API podcast show does not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getAnnouncements(locale) {
      const parsed = publicAnnouncementsDto.safeParse(
        await getJson(`/announcements?locale=${encodeURIComponent(locale)}`),
      );
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API announcements do not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getChallenge(locale) {
      const parsed = publicChallengeDto.safeParse(
        await getJson(`/challenge?locale=${encodeURIComponent(locale)}`),
      );
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API challenge does not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    async getDevotional(slug, locale) {
      const body = await getJson(
        // The site never needs the quiz's answers: its quiz is graded on the server.
        `/challenge/devotionals/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}&grading=server`,
        { nullOn404: true },
      );
      if (body === null) return null;
      const parsed = publicDevotionalDto.safeParse(body);
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API devotional does not match the contract",
          null,
        );
      }
      return parsed.data;
    },
    recordPostView: postView,
    async subscribeNewsletter(body) {
      await postJson("/newsletter/subscribe", body, body.ip);
    },
    async confirmNewsletter(token) {
      await postJson("/newsletter/confirm", { token });
    },
    async unsubscribeNewsletter(token) {
      await postJson("/newsletter/unsubscribe", { token });
    },
    async grantPreviewAccess(key, visitorIp) {
      const response = await postJson("/preview-access", { key }, visitorIp);
      const parsed = previewAccessDto.safeParse(await response.json());
      if (!parsed.success) {
        throw new PublicApiError(
          "Public API preview access does not match the contract",
          null,
        );
      }
      return parsed.data.token;
    },
    async checkPreviewAccess(token) {
      await postJson("/preview-access/check", { token });
    },
  };
}

import { type AnnouncementsAppType, app } from "@ancla/api";
import { hc } from "hono/client";
import { headers } from "next/headers";
import { inProcessFetch } from "../createInProcessApiClient";

/** Placeholder origin: requests never leave the process, but `hc` needs an absolute URL. */
const IN_PROCESS_BASE_URL = "http://localhost/api";

export type ServerAnnouncementsApiClient = ReturnType<typeof hc<AnnouncementsAppType>>;

/**
 * Announcements client for Server Components: calls the Hono app in process with the current
 * request's cookie. Never import it from a Client Component (it pulls the API and Prisma).
 */
export async function createServerAnnouncementsApiClient(): Promise<ServerAnnouncementsApiClient> {
  const requestHeaders = await headers();
  return hc<AnnouncementsAppType>(IN_PROCESS_BASE_URL, {
    fetch: inProcessFetch({
      dispatch: (request) => app.request(request),
      cookie: requestHeaders.get("cookie"),
      userAgent: requestHeaders.get("user-agent"),
      forwardedFor: requestHeaders.get("x-forwarded-for"),
    }),
  });
}

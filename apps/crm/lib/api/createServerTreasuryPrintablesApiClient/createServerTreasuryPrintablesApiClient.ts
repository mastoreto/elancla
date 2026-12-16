import { app, type TreasuryPrintablesAppType } from "@ancla/api";
import { hc } from "hono/client";
import { headers } from "next/headers";
import { inProcessFetch } from "../createInProcessApiClient";

/** Placeholder origin: requests never leave the process, but `hc` needs an absolute URL. */
const IN_PROCESS_BASE_URL = "http://localhost/api";

export type ServerTreasuryPrintablesApiClient = ReturnType<typeof hc<TreasuryPrintablesAppType>>;

/**
 * Client of the printable treasury data (book, cash voucher, pending documents) for Server
 * Components: calls the Hono app in process with the current request's cookie. Each call is
 * audited by the API (D-17). Never import it from a Client Component.
 */
export async function createServerTreasuryPrintablesApiClient(): Promise<ServerTreasuryPrintablesApiClient> {
  const requestHeaders = await headers();
  return hc<TreasuryPrintablesAppType>(IN_PROCESS_BASE_URL, {
    fetch: inProcessFetch({
      dispatch: (request) => app.request(request),
      cookie: requestHeaders.get("cookie"),
      userAgent: requestHeaders.get("user-agent"),
      forwardedFor: requestHeaders.get("x-forwarded-for"),
    }),
  });
}

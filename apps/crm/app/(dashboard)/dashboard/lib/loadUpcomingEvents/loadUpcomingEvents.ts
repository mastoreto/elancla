import type { EventListItemDto } from "@ancla/contracts";
import { createServerCalendarApiClient } from "@/lib/api/createServerCalendarApiClient";
import { pickUpcomingEvents } from "../../utils/pickUpcomingEvents";

const CHURCH_TIME_ZONE = "America/Montevideo";
const UPCOMING_LIMIT = 4;

/** Next events from this year and the following one; `null` when the calendar cannot be read. */
export async function loadUpcomingEvents(now: Date): Promise<EventListItemDto[] | null> {
  // en-CA formats as YYYY-MM-DD, comparable with the dates of the API.
  const today = now.toLocaleDateString("en-CA", { timeZone: CHURCH_TIME_ZONE });
  const year = Number(today.slice(0, 4));
  try {
    const api = await createServerCalendarApiClient();
    const responses = await Promise.all(
      [year, year + 1].map((wanted) =>
        api.content.calendar.events.$get({ query: { year: String(wanted) } }),
      ),
    );
    if (!responses[0]?.ok) return null;
    const lists = await Promise.all(
      responses.map(async (response) => (response.ok ? (await response.json()).items : [])),
    );
    return pickUpcomingEvents(lists.flat(), today, UPCOMING_LIMIT);
  } catch {
    return null;
  }
}

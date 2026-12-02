import Link from "next/link";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { loadUpcomingEvents } from "../../lib/loadUpcomingEvents";
import { formatLongDate } from "../../utils";

const upcomingEventsCardDashboardPage = {
  list: cn("flex flex-col gap-1.5"),
  item: cn("flex flex-col rounded-[20px] bg-secondary px-3.5 py-2.5 text-[13.5px]"),
  title: cn("truncate font-bold"),
  date: cn("text-xs text-[var(--tinta-apagada)]"),
  empty: cn("text-[13.5px] text-[var(--tinta-apagada)]"),
};

export async function UpcomingEventsCard({ now }: { now: Date }) {
  const events = await loadUpcomingEvents(now);
  if (!events) return null;

  return (
    <BoardCard data-testid="summary-events-card">
      <BoardCardHeader
        action={
          <BoardButton href={getChurchRoutePath("calendar")} size="sm">
            Ver
          </BoardButton>
        }
        title="Próximos eventos"
      />
      {events.length === 0 ? (
        <p className={upcomingEventsCardDashboardPage.empty}>No hay eventos por delante.</p>
      ) : (
        <ul className={upcomingEventsCardDashboardPage.list}>
          {events.map((event) => (
            <li key={event.id}>
              <Link
                className={upcomingEventsCardDashboardPage.item}
                href={getChurchRoutePath("calendar", "events", event.id)}
              >
                <span className={upcomingEventsCardDashboardPage.title}>
                  {event.titles.es ?? Object.values(event.titles)[0] ?? "Sin título"}
                </span>
                <span className={upcomingEventsCardDashboardPage.date}>
                  {/* Noon keeps the calendar day whatever the server's time zone. */}
                  {formatLongDate(new Date(`${event.startDate}T12:00:00`))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </BoardCard>
  );
}

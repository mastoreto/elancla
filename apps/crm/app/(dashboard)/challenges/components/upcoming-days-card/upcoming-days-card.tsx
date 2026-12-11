import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { cn } from "@/lib/utils";
import { formatReleaseAt } from "../../utils/formatReleaseAt";

const upcomingDaysCardChallengesPage = {
  list: cn("flex flex-col gap-1"),
  row: cn(
    "grid grid-cols-[56px_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 rounded-2xl px-3 py-2.5",
    "sm:grid-cols-[56px_minmax(0,1fr)_110px_180px]",
    "odd:bg-secondary/60",
  ),
  day: cn("text-[15px] font-bold tabular-nums"),
  title: cn("min-w-0 truncate text-sm font-semibold"),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  muted: cn("truncate text-[13px] text-[var(--tinta-suave)]"),
  empty: cn("py-4 text-center text-sm text-[var(--tinta-apagada)]"),
};

const KIND_LABELS = {
  article: "Artículo",
  quiz: "Cuestionario",
} satisfies Record<ChallengeDevotionalListItemDto["kind"], string>;

interface UpcomingDaysCardProps {
  items: readonly ChallengeDevotionalListItemDto[];
  timezone: string;
}

/** The next contents to go out, with the moment each one is released. */
export function UpcomingDaysCard({ items, timezone }: UpcomingDaysCardProps) {
  return (
    <BoardCard data-testid="challenge-upcoming-days">
      <BoardCardHeader subtitle={`Hora de la iglesia: ${timezone}.`} title="Próximos días" />
      {items.length === 0 ? (
        <p className={upcomingDaysCardChallengesPage.empty}>No quedan días por liberar.</p>
      ) : (
        <ul className={upcomingDaysCardChallengesPage.list}>
          {items.map((item) => (
            <li className={upcomingDaysCardChallengesPage.row} key={item.id}>
              <span className={upcomingDaysCardChallengesPage.day}>Día {item.day ?? "—"}</span>
              <span
                className={cn(
                  upcomingDaysCardChallengesPage.title,
                  !item.title && upcomingDaysCardChallengesPage.untitled,
                )}
              >
                {item.title ?? "Sin título"}
              </span>
              <span className={upcomingDaysCardChallengesPage.muted}>{KIND_LABELS[item.kind]}</span>
              <span className={upcomingDaysCardChallengesPage.muted}>
                {formatReleaseAt(item.releaseAt, timezone)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </BoardCard>
  );
}

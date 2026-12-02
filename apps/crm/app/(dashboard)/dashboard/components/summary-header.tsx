import { PERMISSIONS } from "@ancla/contracts";
import { Download, Plus } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { Can } from "@/lib/authz/Gate";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";

const summaryHeaderDashboardPage = {
  container: cn("flex flex-wrap items-center gap-3.5"),
  text: cn("flex min-w-0 flex-1 flex-col gap-1"),
  title: cn("font-display text-[34px] leading-tight font-semibold tracking-tight"),
  subtitle: cn("text-[14.5px] text-[var(--tinta-suave)]"),
};

interface SummaryHeaderProps {
  greeting: string;
  /** Null when there is no session (development auth bypass). */
  firstName: string | null;
  dateLabel: string;
  churchName: string;
  /** The role sees the money of the church. */
  showsTreasury: boolean;
}

export function SummaryHeader({
  greeting,
  firstName,
  dateLabel,
  churchName,
  showsTreasury,
}: SummaryHeaderProps) {
  return (
    <header className={summaryHeaderDashboardPage.container}>
      <div className={summaryHeaderDashboardPage.text}>
        <h2 className={summaryHeaderDashboardPage.title}>
          {greeting}
          {firstName ? `, ${firstName}` : ""}.
        </h2>
        <p className={summaryHeaderDashboardPage.subtitle}>
          {showsTreasury ? "Así está la tesorería de" : "Este es tu resumen en"} Iglesia{" "}
          {churchName} este {dateLabel}.
        </p>
      </div>
      <Can permission={PERMISSIONS.reports.view}>
        <BoardButton href={getChurchRoutePath("reports")}>
          <Download aria-hidden="true" className="size-[17px]" />
          Exportar
        </BoardButton>
      </Can>
      <Can permission={PERMISSIONS.movements.create}>
        <BoardButton href={getChurchRoutePath("movements")} variant="primary">
          <Plus aria-hidden="true" className="size-[17px]" />
          Nuevo movimiento
        </BoardButton>
      </Can>
    </header>
  );
}

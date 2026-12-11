"use client";

import type { ChallengeStatsDto } from "@ancla/contracts";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { ProgressBar } from "@/components/dashboard/board/progress-bar";
import { StatCard, StatCardGrid } from "@/components/dashboard/board/stat-card";
import { cn } from "@/lib/utils";

const challengeStatsChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
  weeks: cn("flex flex-col gap-3 pt-2"),
  week: cn("grid grid-cols-[90px_1fr_110px] items-center gap-3 text-[13.5px]"),
  weekLabel: cn("font-bold"),
  weekCount: cn("text-right text-[var(--tinta-suave)]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

const percentOf = (part: number, total: number): number =>
  total === 0 ? 0 : Math.round((part / total) * 100);

const people = (count: number): string => `${count} ${count === 1 ? "persona" : "personas"}`;

interface ChallengeStatsProps {
  stats: ChallengeStatsDto | null;
}

/** How the edition is going, anonymous participants included (D-62). */
export function ChallengeStats({ stats }: ChallengeStatsProps) {
  if (!stats) {
    return (
      <BoardCard>
        <p className={challengeStatsChallengesPage.empty}>
          No se pudieron cargar las estadísticas.
        </p>
      </BoardCard>
    );
  }

  return (
    <div className={challengeStatsChallengesPage.container}>
      <StatCardGrid>
        <StatCard
          detail={`${stats.registered} con correo · web ${stats.byClient.web} · Android ${stats.byClient.android}`}
          label="Participantes"
          value={String(stats.participants)}
        />
        <StatCard
          detail={`${percentOf(stats.readToday, stats.participants)} % de quienes participan`}
          label="Leyeron hoy"
          value={String(stats.readToday)}
        />
        <StatCard
          detail={`${percentOf(stats.completed, stats.participants)} % de quienes participan`}
          label="Completaron el desafío"
          value={String(stats.completed)}
        />
        <StatCard
          detail="Navegadores con el recordatorio diario activo"
          label="Recordatorios web"
          value={String(stats.pushSubscriptions)}
        />
      </StatCardGrid>
      <BoardCard>
        <BoardCardHeader
          subtitle="Cuántas personas leyeron todos los devocionales de cada semana."
          title="Semanas completas"
        />
        {stats.weeks.length === 0 ? (
          <p className={challengeStatsChallengesPage.empty}>Todavía no hay semanas para mostrar.</p>
        ) : (
          <div className={challengeStatsChallengesPage.weeks}>
            {stats.weeks.map((week) => (
              <div className={challengeStatsChallengesPage.week} key={week.week}>
                <span className={challengeStatsChallengesPage.weekLabel}>Semana {week.week}</span>
                <ProgressBar
                  label={`Semana ${week.week}`}
                  value={percentOf(week.completed, stats.participants)}
                />
                <span className={challengeStatsChallengesPage.weekCount}>
                  {people(week.completed)}
                </span>
              </div>
            ))}
          </div>
        )}
      </BoardCard>
    </div>
  );
}

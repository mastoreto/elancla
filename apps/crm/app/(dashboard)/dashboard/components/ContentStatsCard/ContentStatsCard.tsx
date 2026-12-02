import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { cn } from "@/lib/utils";
import { type ContentKind, loadContentItems } from "../../lib/loadContentItems";
import { countByState } from "../../utils/countByState";

const contentStatsCardDashboardPage = {
  list: cn("grid grid-cols-3 gap-2"),
  stat: cn("flex flex-col-reverse gap-1 rounded-[20px] bg-secondary p-3"),
  label: cn("text-xs text-[var(--tinta-suave)]"),
  value: cn("font-display text-[28px] leading-none font-semibold tabular-nums"),
};

interface ContentStatsCardProps {
  kind: ContentKind;
  title: string;
  href: string;
}

export async function ContentStatsCard({ kind, title, href }: ContentStatsCardProps) {
  const items = await loadContentItems(kind);
  if (!items) return null;
  const counts = countByState(items);
  const stats = [
    { label: "Publicados", value: counts.published },
    { label: "En revisión", value: counts.inReview },
    { label: "Borradores", value: counts.drafts },
  ];

  return (
    <BoardCard data-testid={`summary-${kind}-card`}>
      <BoardCardHeader
        action={
          <BoardButton href={href} size="sm">
            Ver
          </BoardButton>
        }
        title={title}
      />
      <dl className={contentStatsCardDashboardPage.list}>
        {stats.map((stat) => (
          <div className={contentStatsCardDashboardPage.stat} key={stat.label}>
            <dt className={contentStatsCardDashboardPage.label}>{stat.label}</dt>
            <dd className={contentStatsCardDashboardPage.value}>{stat.value}</dd>
          </div>
        ))}
      </dl>
    </BoardCard>
  );
}

import Link from "next/link";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { IconBubble } from "@/components/dashboard/board/icon-bubble";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import type { PendingApproval } from "../types";

const pendingApprovalsCardDashboardPage = {
  header: cn("mb-3.5 flex items-center gap-2"),
  title: cn("font-display text-[22px] font-medium tracking-tight whitespace-nowrap"),
  count: cn("underline decoration-[1.5px] underline-offset-[5px]"),
  spacer: cn("flex-1"),
  list: cn("flex flex-col gap-2"),
  item: cn("relative flex items-center gap-3 rounded-[20px] bg-white/70 p-3"),
  link: cn(
    "truncate text-[13.5px] font-bold after:absolute after:inset-0 after:rounded-[20px] focus-visible:after:ring-2 focus-visible:after:ring-ring",
  ),
  empty: cn("py-4 text-center text-[13px] text-[var(--tinta-suave)]"),
  avatar: cn("size-9 text-[13px] font-extrabold shadow-[0_0_0_2px_#fff]"),
  text: cn("flex min-w-0 flex-1 flex-col leading-snug"),
  owner: cn("truncate text-xs text-[var(--tinta-apagada)]"),
  amount: cn("text-[13.5px] tabular-nums"),
};

interface PendingApprovalsCardProps {
  approvals: PendingApproval[];
  /** There are more pending expenses than the list holds. */
  hasMore: boolean;
}

export function PendingApprovalsCard({ approvals, hasMore }: PendingApprovalsCardProps) {
  return (
    <BoardCard surface="gold">
      <div className={pendingApprovalsCardDashboardPage.header}>
        <h2 className={pendingApprovalsCardDashboardPage.title}>
          Por aprobar{" "}
          <span className={pendingApprovalsCardDashboardPage.count}>
            {approvals.length}
            {hasMore ? "+" : ""}
          </span>
        </h2>
        <span className={pendingApprovalsCardDashboardPage.spacer} />
        <BoardButton
          href={`${getChurchRoutePath("movements")}?status=pending_approval`}
          size="sm"
          variant="dark"
        >
          Revisar
        </BoardButton>
      </div>
      {approvals.length === 0 ? (
        <p className={pendingApprovalsCardDashboardPage.empty}>No hay egresos esperando votos.</p>
      ) : null}
      <ul className={pendingApprovalsCardDashboardPage.list}>
        {approvals.map((approval) => (
          <li className={pendingApprovalsCardDashboardPage.item} key={approval.id}>
            <IconBubble className={pendingApprovalsCardDashboardPage.avatar} tone={approval.tone}>
              {approval.initials}
            </IconBubble>
            <div className={pendingApprovalsCardDashboardPage.text}>
              <Link className={pendingApprovalsCardDashboardPage.link} href={approval.href}>
                {approval.title}
              </Link>
              <span className={pendingApprovalsCardDashboardPage.owner}>{approval.owner}</span>
            </div>
            <b className={pendingApprovalsCardDashboardPage.amount}>{approval.amount}</b>
          </li>
        ))}
      </ul>
    </BoardCard>
  );
}

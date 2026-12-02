import type { InboxItemDto } from "@ancla/contracts";
import Link from "next/link";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { CONTENT_TYPE_LABELS } from "@/lib/contentTypeLabels";
import { loadEditorialInbox } from "@/lib/loadEditorialInbox";
import { cn } from "@/lib/utils";

const editorialInboxCardDashboardPage = {
  group: cn("flex flex-col gap-1.5 not-first:mt-4"),
  groupTitle: cn("text-xs font-bold tracking-wide text-[var(--tinta-suave)] uppercase"),
  list: cn("flex flex-col gap-1.5"),
  item: cn("flex flex-col rounded-[20px] bg-secondary px-3.5 py-2.5 text-[13.5px]"),
  itemTitle: cn("font-bold"),
  itemMeta: cn("text-xs text-[var(--tinta-apagada)]"),
  empty: cn("text-[13.5px] text-[var(--tinta-apagada)]"),
};

function InboxGroup({ title, items }: { title: string; items: InboxItemDto[] }) {
  if (items.length === 0) return null;
  return (
    <div className={editorialInboxCardDashboardPage.group}>
      <h3 className={editorialInboxCardDashboardPage.groupTitle}>
        {title} ({items.length})
      </h3>
      <ul className={editorialInboxCardDashboardPage.list}>
        {items.map((item) => (
          <li key={item.revisionId}>
            <Link className={editorialInboxCardDashboardPage.item} href={item.crmPath}>
              <span className={editorialInboxCardDashboardPage.itemTitle}>
                {CONTENT_TYPE_LABELS[item.contentType]}
              </span>
              <span className={editorialInboxCardDashboardPage.itemMeta}>
                {item.author.name} · versión {item.number}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function EditorialInboxCard() {
  const inbox = await loadEditorialInbox();
  if (!inbox) return null;
  const isEmpty = inbox.toReview.length + inbox.changesRequested.length === 0;

  return (
    <BoardCard data-testid="summary-inbox-card">
      <BoardCardHeader title="Revisiones pendientes" />
      {isEmpty ? (
        <p className={editorialInboxCardDashboardPage.empty}>No tenés pendientes.</p>
      ) : null}
      <InboxGroup items={inbox.toReview} title="Para revisar" />
      <InboxGroup items={inbox.changesRequested} title="Te pidieron cambios" />
    </BoardCard>
  );
}

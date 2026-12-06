"use client";

import {
  type NewsletterSubscriberCountsDto,
  type NewsletterSubscriberDto,
  PERMISSIONS,
} from "@ancla/contracts";
import { useState } from "react";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardPagination } from "@/components/dashboard/board/board-pagination";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { paginate } from "@/components/dashboard/content";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import type { SubscriberFilters } from "../../types";
import { filterSubscribers, NO_SUBSCRIBER_FILTERS } from "../../utils/filterSubscribers";
import { SubscriberCounts } from "../subscriber-counts";
import {
  SUBSCRIBERS_TABLE_COLUMNS,
  SUBSCRIBERS_TABLE_HEADERS,
  SubscriberRow,
} from "../subscriber-row";
import { SubscribersToolbar } from "../subscribers-toolbar";

const SUBSCRIBERS_PAGE_SIZE = 20;

const subscribersTabNewsletterPage = {
  container: cn("flex flex-col gap-[18px]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface SubscribersTabProps {
  subscribers: readonly NewsletterSubscriberDto[];
  counts: NewsletterSubscriberCountsDto;
}

/** Totals, filters and the paged list of subscribers with their actions. */
export function SubscribersTab({ subscribers, counts }: SubscribersTabProps) {
  const access = useAccess();
  const [filters, setFilters] = useState<SubscriberFilters>(NO_SUBSCRIBER_FILTERS);
  const [page, setPage] = useState(1);
  const filtered = filterSubscribers(subscribers, filters);
  const paged = paginate(filtered, page, SUBSCRIBERS_PAGE_SIZE);

  return (
    <div className={subscribersTabNewsletterPage.container}>
      <SubscriberCounts counts={counts} />
      <SubscribersToolbar
        filters={filters}
        onFiltersChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
      />
      <BoardCard>
        {paged.items.length === 0 ? (
          <p className={subscribersTabNewsletterPage.empty}>
            {subscribers.length === 0
              ? "Todavía no hay suscriptores."
              : "Ningún suscriptor coincide con los filtros."}
          </p>
        ) : (
          <>
            <BoardTableHead
              columns={SUBSCRIBERS_TABLE_COLUMNS}
              labels={SUBSCRIBERS_TABLE_HEADERS}
            />
            <BoardTableList>
              {paged.items.map((subscriber) => (
                <SubscriberRow
                  canDelete={can(access, PERMISSIONS.newsletter.delete)}
                  canUnsubscribe={can(access, PERMISSIONS.newsletter.edit)}
                  key={subscriber.id}
                  subscriber={subscriber}
                />
              ))}
            </BoardTableList>
          </>
        )}
        <BoardPagination
          onPageChange={setPage}
          page={paged.page}
          pageCount={paged.pageCount}
          pageSize={SUBSCRIBERS_PAGE_SIZE}
          total={filtered.length}
        />
      </BoardCard>
    </div>
  );
}

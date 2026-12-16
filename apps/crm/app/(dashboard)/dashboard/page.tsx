import {
  type SummaryLayoutDto,
  type SummaryWidgetKey,
  visibleSummaryWidgets,
} from "@ancla/contracts";
import { redirect } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { getAccess, getRolePreview } from "@/lib/authz/getAccess";
import { churchConfig, getChurchRoutePath } from "@/lib/church";
import { applyLayout, DEFAULT_SUMMARY_ORDER } from "@/lib/summary";
import { cn } from "@/lib/utils";
import {
  BalanceCards,
  ContentStatsCard,
  EditorialInboxCard,
  OwnPlaceholderCard,
  PendingApprovalsCard,
  PendingCalendarCard,
  ProjectBudgetsCard,
  QuickActionsCard,
  RecentMovementsCard,
  SummaryGrid,
  SummaryHeader,
  TreasuryNotesCard,
  UpcomingEventsCard,
} from "./components";
import { projectBudgets, treasuryNote } from "./data/summary";
import { loadPendingCalendar } from "./lib/loadPendingCalendar";
import {
  loadBalanceCards,
  loadPendingApprovals,
  loadRecentMovements,
} from "./lib/loadTreasurySummary";
import type { SummaryItem } from "./types";
import { formatLongDate, getGreeting } from "./utils";

const DEFAULT_LAYOUT: SummaryLayoutDto = { order: [], locked: [], hidden: [] };

const dashboardPage = {
  stack: cn("flex flex-col gap-5"),
  empty: cn("rounded-[28px] bg-card p-[22px] text-[13.5px] text-[var(--tinta-apagada)]"),
};

/** `null` when it cannot be read (no session): the summary then keeps the default arrangement. */
async function getLayout(): Promise<SummaryLayoutDto | null> {
  const api = await createServerApiClient();
  const response = await api.me["summary-layout"].$get();
  return response.ok ? await response.json() : null;
}

async function getFirstName(): Promise<string | null> {
  const api = await createServerApiClient();
  const response = await api.me.$get();
  if (!response.ok) {
    return null;
  }
  const { name } = await response.json();
  return name.split(" ")[0] || null;
}

export default async function DashboardPage() {
  const access = await getAccess();
  if (!access) redirect("/");

  // Only the visible cards are rendered, so what a role does not see is never queried (D-09).
  const visible = visibleSummaryWidgets(access);
  const shows = (key: SummaryWidgetKey) => visible.has(key);
  const now = new Date();
  const [
    firstName,
    layout,
    preview,
    pendingCalendar,
    balanceSummary,
    recentMovements,
    pendingApprovals,
  ] = await Promise.all([
    getFirstName(),
    getLayout(),
    getRolePreview(),
    shows("calendar.pending") ? loadPendingCalendar() : null,
    shows("treasury.balances") ? loadBalanceCards() : null,
    shows("treasury.recentMovements") ? loadRecentMovements() : null,
    shows("treasury.pendingApprovals") ? loadPendingApprovals() : null,
  ]);

  // The CRM arrangement. The roles may set another default, and each person may change theirs.
  const candidates: (SummaryItem | false)[] = [
    shows("treasury.balances") && {
      id: "treasury.balances",
      label: "Saldos",
      size: "full",
      node: (
        <BalanceCards cards={balanceSummary?.cards ?? []} funds={balanceSummary?.funds ?? []} />
      ),
    },
    shows("treasury.recentMovements") && {
      id: "treasury.recentMovements",
      label: "Movimientos recientes",
      size: "wide",
      node: <RecentMovementsCard movements={recentMovements ?? []} />,
    },
    shows("my.requests") && {
      id: "my.requests",
      label: "Mis solicitudes",
      size: "single",
      node: (
        <OwnPlaceholderCard
          message="Vas a ver acá el estado de tus solicitudes cuando la tesorería esté disponible."
          testId="summary-my-requests-card"
          title="Mis solicitudes"
        />
      ),
    },
    shows("my.budgetMovements") && {
      id: "my.budgetMovements",
      label: "Movimientos de mis presupuestos",
      size: "single",
      node: (
        <OwnPlaceholderCard
          message="Vas a ver acá los movimientos de tus presupuestos cuando la tesorería esté disponible."
          testId="summary-my-budgets-card"
          title="Movimientos de mis presupuestos"
        />
      ),
    },
    shows("calendar.pending") && {
      id: "calendar.pending",
      label: "Calendario pendiente",
      size: "single",
      node: <PendingCalendarCard pending={pendingCalendar} />,
    },
    shows("treasury.pendingApprovals") && {
      id: "treasury.pendingApprovals",
      label: "Por aprobar",
      size: "single",
      node: (
        <PendingApprovalsCard
          approvals={pendingApprovals?.items ?? []}
          hasMore={pendingApprovals?.hasMore ?? false}
        />
      ),
    },
    shows("treasury.projectBudgets") && {
      id: "treasury.projectBudgets",
      label: "Presupuestos de proyectos",
      size: "single",
      node: <ProjectBudgetsCard budgets={projectBudgets} />,
    },
    { id: "quickActions", label: "Acciones rápidas", size: "single", node: <QuickActionsCard /> },
    shows("treasury.notes") && {
      id: "treasury.notes",
      label: "Notas de tesorería",
      size: "single",
      node: <TreasuryNotesCard note={treasuryNote} />,
    },
    shows("editorial.inbox") && {
      id: "editorial.inbox",
      label: "Revisiones pendientes",
      size: "single",
      node: <EditorialInboxCard />,
    },
    shows("blog.stats") && {
      id: "blog.stats",
      label: "Blog",
      size: "single",
      node: <ContentStatsCard href={getChurchRoutePath("blog")} kind="blog" title="Blog" />,
    },
    shows("sermons.stats") && {
      id: "sermons.stats",
      label: "Prédicas",
      size: "single",
      node: (
        <ContentStatsCard href={getChurchRoutePath("sermons")} kind="sermons" title="Prédicas" />
      ),
    },
    shows("podcasts.stats") && {
      id: "podcasts.stats",
      label: "Podcast",
      size: "single",
      node: (
        <ContentStatsCard href={getChurchRoutePath("podcasts")} kind="podcasts" title="Podcast" />
      ),
    },
    shows("events.upcoming") && {
      id: "events.upcoming",
      label: "Próximos eventos",
      size: "single",
      node: <UpcomingEventsCard now={now} />,
    },
  ];
  const available = candidates.filter((item): item is SummaryItem => item !== false);
  const byId = new Map(available.map((item) => [item.id, item]));
  const items = applyLayout(
    applyLayout(
      available.map((item) => item.id),
      DEFAULT_SUMMARY_ORDER,
    ),
    access.summaryOrder,
  ).map((id) => byId.get(id) as SummaryItem);
  // While previewing a role the admin sees that role's default, not their own arrangement.
  const isPreview = Boolean(preview?.active);

  return (
    <div className={dashboardPage.stack}>
      <SummaryHeader
        churchName={churchConfig.name}
        dateLabel={formatLongDate(now)}
        firstName={firstName}
        greeting={getGreeting(now.getHours())}
        showsTreasury={shows("treasury.balances")}
      />
      {visible.size === 0 ? (
        <p className={dashboardPage.empty}>
          Tu rol todavía no tiene tarjetas en el resumen. Podés pedirle a un administrador que las
          configure.
        </p>
      ) : null}
      <SummaryGrid
        canCustomize={layout !== null && !isPreview}
        items={items}
        layout={(isPreview ? null : layout) ?? DEFAULT_LAYOUT}
      />
    </div>
  );
}

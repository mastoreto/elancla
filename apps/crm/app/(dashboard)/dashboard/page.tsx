import { type SummaryWidgetKey, visibleSummaryWidgets } from "@ancla/contracts";
import { redirect } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { getAccess } from "@/lib/authz/getAccess";
import { churchConfig, getChurchRoutePath } from "@/lib/church";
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
  SummaryHeader,
  TreasuryNotesCard,
  UpcomingEventsCard,
} from "./components";
import {
  balanceCards,
  pendingApprovals,
  projectBudgets,
  recentMovements,
  treasuryNote,
} from "./data/summary";
import { loadPendingCalendar } from "./lib/loadPendingCalendar";
import { formatLongDate, getGreeting } from "./utils";

const dashboardPage = {
  stack: cn("flex flex-col gap-5"),
  columns: cn("grid items-start gap-[18px] xl:grid-cols-[1.55fr_1fr]"),
  aside: cn("flex flex-col gap-[18px]"),
  grid: cn("grid items-start gap-[18px] empty:hidden md:grid-cols-2 xl:grid-cols-3"),
  empty: cn("rounded-[28px] bg-card p-[22px] text-[13.5px] text-[var(--tinta-apagada)]"),
};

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
  const [firstName, pendingCalendar] = await Promise.all([
    getFirstName(),
    shows("calendar.pending") ? loadPendingCalendar() : null,
  ]);

  const sideCards = (
    <>
      {shows("my.requests") ? (
        <OwnPlaceholderCard
          message="Vas a ver acá el estado de tus solicitudes cuando la tesorería esté disponible."
          testId="summary-my-requests-card"
          title="Mis solicitudes"
        />
      ) : null}
      {shows("my.budgetMovements") ? (
        <OwnPlaceholderCard
          message="Vas a ver acá los movimientos de tus presupuestos cuando la tesorería esté disponible."
          testId="summary-my-budgets-card"
          title="Movimientos de mis presupuestos"
        />
      ) : null}
      <PendingCalendarCard pending={pendingCalendar} />
      {shows("treasury.pendingApprovals") ? (
        <PendingApprovalsCard approvals={pendingApprovals} />
      ) : null}
      {shows("treasury.projectBudgets") ? <ProjectBudgetsCard budgets={projectBudgets} /> : null}
      <QuickActionsCard />
      {shows("treasury.notes") ? <TreasuryNotesCard note={treasuryNote} /> : null}
    </>
  );
  const contentCards = (
    <>
      {shows("editorial.inbox") ? <EditorialInboxCard /> : null}
      {shows("blog.stats") ? (
        <ContentStatsCard href={getChurchRoutePath("blog")} kind="blog" title="Blog" />
      ) : null}
      {shows("sermons.stats") ? (
        <ContentStatsCard href={getChurchRoutePath("sermons")} kind="sermons" title="Prédicas" />
      ) : null}
      {shows("podcasts.stats") ? (
        <ContentStatsCard href={getChurchRoutePath("podcasts")} kind="podcasts" title="Podcast" />
      ) : null}
      {shows("events.upcoming") ? <UpcomingEventsCard now={now} /> : null}
    </>
  );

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
      {shows("treasury.balances") ? <BalanceCards cards={balanceCards} /> : null}
      {shows("treasury.recentMovements") ? (
        <>
          <div className={dashboardPage.columns}>
            <RecentMovementsCard movements={recentMovements} />
            <aside className={dashboardPage.aside}>{sideCards}</aside>
          </div>
          <div className={dashboardPage.grid}>{contentCards}</div>
        </>
      ) : (
        <div className={dashboardPage.grid}>
          {sideCards}
          {contentCards}
        </div>
      )}
    </div>
  );
}

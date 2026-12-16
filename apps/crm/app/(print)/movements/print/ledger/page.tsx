import { LEDGER_MAX_DAYS } from "@ancla/contracts";
import { format } from "date-fns";
import type { Metadata } from "next";
import { getChurchRoutePath } from "@/lib/church";
import { formatPlatformDate } from "@/lib/formatPlatformDate";
import { PrintNotice } from "../components/PrintNotice";
import { PrintPeriodForm } from "../components/PrintPeriodForm";
import { PrintPrompt } from "../components/PrintPrompt";
import { PrintSheet } from "../components/PrintSheet";
import { loadLedger, loadLedgerAccounts } from "../lib";
import { firstDayOfMonth, parseLedgerSearch, type SearchParams } from "../utils";
import { LedgerDocument } from "./components/LedgerDocument";

const TODAY_FORMAT = "yyyy-MM-dd";
const MOVEMENTS_HREF = getChurchRoutePath("movements");
const PERIOD_HINT = `El libro cubre hasta ${LEDGER_MAX_DAYS} días.`;
const PROMPT_TEXT =
  "Elige el período del libro de tesorería: caja y banco, con saldo inicial y final.";

export const metadata: Metadata = {
  title: "Libro de tesorería",
  robots: { index: false, follow: false },
};

interface LedgerPrintPageProps {
  searchParams: Promise<SearchParams>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function LedgerPrintPage({ searchParams }: LedgerPrintPageProps) {
  const search = parseLedgerSearch(await searchParams);
  const accounts = (await loadLedgerAccounts()).map(({ id, name }) => ({ id, name }));
  const today = format(new Date(), TODAY_FORMAT);
  const form = (
    <PrintPeriodForm
      accountId={search.accountId}
      accounts={accounts}
      from={search.from ?? firstDayOfMonth(today)}
      hint={PERIOD_HINT}
      required={true}
      to={search.to ?? today}
    />
  );

  // The book is audited when it is extracted, so it only loads once a whole period was chosen.
  if (!(search.from && search.to)) {
    return (
      <PrintPrompt
        backHref={MOVEMENTS_HREF}
        backLabel="Movimientos"
        description={PROMPT_TEXT}
        title="Libro de tesorería"
      >
        {form}
      </PrintPrompt>
    );
  }

  const result = await loadLedger({
    from: search.from,
    to: search.to,
    accountId: search.accountId,
  });
  if (!result.ok) {
    return (
      <PrintPrompt
        backHref={MOVEMENTS_HREF}
        backLabel="Movimientos"
        description={PROMPT_TEXT}
        title="Libro de tesorería"
      >
        <PrintNotice tone="warning">{result.message}</PrintNotice>
        {form}
      </PrintPrompt>
    );
  }

  const ledger = result.data;
  return (
    <PrintSheet
      backHref={MOVEMENTS_HREF}
      backLabel="Movimientos"
      controls={form}
      header={ledger}
      subtitle={`Del ${formatPlatformDate(ledger.from)} al ${formatPlatformDate(ledger.to)}`}
      title="Libro de tesorería"
    >
      <LedgerDocument ledger={ledger} />
    </PrintSheet>
  );
}

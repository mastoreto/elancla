import type { Metadata } from "next";
import { getChurchRoutePath } from "@/lib/church";
import { formatPlatformDate } from "@/lib/formatPlatformDate";
import { PrintNotice } from "../components/PrintNotice";
import { PrintPeriodForm } from "../components/PrintPeriodForm";
import { PrintPrompt } from "../components/PrintPrompt";
import { PrintSheet } from "../components/PrintSheet";
import { loadPendingDocuments } from "../lib";
import { parsePeriodSearch, type SearchParams } from "../utils";
import { PendingDocumentsTable } from "./components/PendingDocumentsTable";

const MOVEMENTS_HREF = getChurchRoutePath("movements");
const TITLE = "Egresos con respaldo pendiente";
const PERIOD_HINT = "Déjalo vacío para ver todos los egresos con respaldo pendiente.";

export const metadata: Metadata = {
  title: TITLE,
  robots: { index: false, follow: false },
};

interface PendingDocumentsPrintPageProps {
  searchParams: Promise<SearchParams>;
}

function describePeriod(from: string | null, to: string | null): string | undefined {
  if (from && to) return `Del ${formatPlatformDate(from)} al ${formatPlatformDate(to)}`;
  if (from) return `Desde el ${formatPlatformDate(from)}`;
  if (to) return `Hasta el ${formatPlatformDate(to)}`;
  return undefined;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function PendingDocumentsPrintPage({
  searchParams,
}: PendingDocumentsPrintPageProps) {
  const period = parsePeriodSearch(await searchParams);
  const result = await loadPendingDocuments(period);
  const form = (
    <PrintPeriodForm
      from={period.from ?? ""}
      hint={PERIOD_HINT}
      required={false}
      to={period.to ?? ""}
    />
  );

  if (!result.ok) {
    return (
      <PrintPrompt
        backHref={MOVEMENTS_HREF}
        backLabel="Movimientos"
        description="Lo que salió de la caja sin factura, ticket o recibo, para la Comisión Fiscal."
        title={TITLE}
      >
        <PrintNotice tone="warning">{result.message}</PrintNotice>
        {form}
      </PrintPrompt>
    );
  }

  const pending = result.data;
  return (
    <PrintSheet
      backHref={MOVEMENTS_HREF}
      backLabel="Movimientos"
      controls={form}
      header={pending}
      subtitle={describePeriod(pending.from, pending.to)}
      title={TITLE}
    >
      <PendingDocumentsTable pending={pending} />
    </PrintSheet>
  );
}

import type { Metadata } from "next";
import { getChurchRoutePath } from "@/lib/church";
import { PrintNotice } from "../../components/PrintNotice";
import { PrintPrompt } from "../../components/PrintPrompt";
import { PrintSheet } from "../../components/PrintSheet";
import { loadCashVoucher } from "../../lib";
import { VoucherDocument } from "./components/VoucherDocument";

const TITLE = "Comprobante de caja";

export const metadata: Metadata = {
  title: TITLE,
  robots: { index: false, follow: false },
};

interface VoucherPrintPageProps {
  params: Promise<{ id: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function VoucherPrintPage({ params }: VoucherPrintPageProps) {
  const { id } = await params;
  const backHref = `${getChurchRoutePath("movements")}?detail=${encodeURIComponent(id)}`;
  const result = await loadCashVoucher(id);

  if (!result.ok) {
    return (
      <PrintPrompt
        backHref={backHref}
        backLabel="Movimiento"
        description="El comprobante de caja se emite de un ingreso o egreso registrado."
        title={TITLE}
      >
        <PrintNotice tone="warning">{result.message}</PrintNotice>
      </PrintPrompt>
    );
  }

  return (
    <PrintSheet backHref={backHref} backLabel="Movimiento" header={result.data} title={TITLE}>
      <VoucherDocument entry={result.data.entry} />
    </PrintSheet>
  );
}

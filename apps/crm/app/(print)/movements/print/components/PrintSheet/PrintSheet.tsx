import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { formatPlatformDate } from "@/lib/formatPlatformDate";
import { cn } from "@/lib/utils";
import type { PrintableHeaderData } from "../../types";
import { PrintButton } from "../PrintButton";
import { PrintHeader } from "../PrintHeader";
import { PrintNotice } from "../PrintNotice";
import { PrintSignatures } from "../PrintSignatures";
import { PrintWatermark } from "../PrintWatermark";

const printSheetMovementsPrint = {
  page: cn("min-h-svh bg-secondary px-4 py-6 print:bg-white print:p-0"),
  toolbar: cn("mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center gap-3 print:hidden"),
  toolbarSpacer: cn("flex-1"),
  icon: cn("size-4"),
  // 210 mm is the width of an A4 sheet; on paper the @page margins frame it instead.
  sheet: cn(
    "treasury-print-sheet relative mx-auto flex max-w-[210mm] flex-col gap-5 bg-white p-[12mm]",
    "text-[12px] text-black shadow-(--sombra)",
    "print:max-w-none print:p-0 print:shadow-none",
  ),
  screenOnly: cn("mx-auto mb-4 flex max-w-[210mm] flex-col gap-3 print:hidden"),
};

interface PrintSheetProps {
  header: PrintableHeaderData;
  title: string;
  subtitle?: string;
  backHref: string;
  /** Where the back button leads, in the words of the screen. */
  backLabel: string;
  /** Controls above the sheet (filters); they never reach the paper. */
  controls?: ReactNode;
  children: ReactNode;
}

/**
 * One printable treasury document: a toolbar with the print button, then an A4 sheet with the
 * legal head, the content, the signature lines and the watermark of who extracted it (D-17).
 */
export function PrintSheet({
  header,
  title,
  subtitle,
  backHref,
  backLabel,
  controls,
  children,
}: PrintSheetProps) {
  const watermark = `${header.issuedByName ?? "Usuario"} · ${formatPlatformDate(header.issueDate)}`;
  const missingLegalData = Object.values(header.issuer).some((value) => value === null);

  return (
    <div className={printSheetMovementsPrint.page}>
      <div className={printSheetMovementsPrint.toolbar}>
        <BoardButton href={backHref} prefetch={false} variant="outline">
          <ArrowLeft aria-hidden="true" className={printSheetMovementsPrint.icon} />
          {backLabel}
        </BoardButton>
        <span className={printSheetMovementsPrint.toolbarSpacer} />
        <PrintButton />
      </div>
      {controls || missingLegalData ? (
        <div className={printSheetMovementsPrint.screenOnly}>
          {controls}
          {missingLegalData ? (
            <PrintNotice tone="warning">
              Faltan datos legales de la iglesia (nombre, RUT, personería o domicilio). Se piden en
              el encabezado de cada impreso: cárgalos en Configuración › Tesorería.
            </PrintNotice>
          ) : null}
        </div>
      ) : null}
      <article className={printSheetMovementsPrint.sheet}>
        <PrintWatermark text={watermark} />
        <PrintHeader header={header} subtitle={subtitle} title={title} />
        {children}
        <PrintSignatures />
      </article>
    </div>
  );
}

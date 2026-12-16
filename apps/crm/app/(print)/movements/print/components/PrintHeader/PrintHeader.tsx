import { formatPlatformDate } from "@/lib/formatPlatformDate";
import { cn } from "@/lib/utils";
import type { PrintableHeaderData } from "../../types";

const MISSING = "—";

const printHeaderMovementsPrint = {
  container: cn("flex flex-col gap-4 border-b-2 border-black pb-4"),
  church: cn("flex flex-col gap-0.5"),
  legalName: cn("font-display text-xl font-bold"),
  legalLine: cn("text-[11px] text-neutral-700"),
  legalLabel: cn("font-bold"),
  document: cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-1"),
  title: cn("font-display text-2xl font-medium tracking-tight"),
  subtitle: cn("text-[12px] text-neutral-700"),
  meta: cn("flex flex-col items-end gap-0.5 text-right text-[11px]"),
  number: cn("font-code text-[13px] font-bold"),
};

interface PrintHeaderProps {
  header: PrintableHeaderData;
  title: string;
  /** The period or the scope the document covers. */
  subtitle?: string;
}

/** The head of every printed treasury document: legal data, title, number and who issued it. */
export function PrintHeader({ header, title, subtitle }: PrintHeaderProps) {
  const { issuer } = header;
  return (
    <header className={printHeaderMovementsPrint.container}>
      <div className={printHeaderMovementsPrint.church}>
        <span className={printHeaderMovementsPrint.legalName}>{issuer.legalName ?? MISSING}</span>
        <span className={printHeaderMovementsPrint.legalLine}>
          <span className={printHeaderMovementsPrint.legalLabel}>RUT:</span>{" "}
          {issuer.taxId ?? MISSING} ·{" "}
          <span className={printHeaderMovementsPrint.legalLabel}>Personería jurídica N.º:</span>{" "}
          {issuer.legalPersonhoodNumber ?? MISSING}
        </span>
        <span className={printHeaderMovementsPrint.legalLine}>
          <span className={printHeaderMovementsPrint.legalLabel}>Domicilio:</span>{" "}
          {issuer.legalAddress ?? MISSING}
        </span>
      </div>
      <div className={printHeaderMovementsPrint.document}>
        <div>
          <h1 className={printHeaderMovementsPrint.title}>{title}</h1>
          {subtitle ? <p className={printHeaderMovementsPrint.subtitle}>{subtitle}</p> : null}
        </div>
        <div className={printHeaderMovementsPrint.meta}>
          <span className={printHeaderMovementsPrint.number}>N.º {header.documentNumber}</span>
          <span>Emitido el {formatPlatformDate(header.issueDate)}</span>
          <span>Por {header.issuedByName ?? MISSING}</span>
        </div>
      </div>
    </header>
  );
}

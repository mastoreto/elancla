import type { CashVoucherEntryDto } from "@ancla/contracts";
import { formatPlatformDate } from "@/lib/formatPlatformDate";
import { formatMoney } from "@/lib/treasury/formatMoney";
import {
  DOCUMENT_STATUS_LABELS,
  DOCUMENT_TYPE_LABELS,
  MOVEMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";

const NO_VALUE = "—";

const voucherDocumentMovementsPrint = {
  container: cn("flex flex-col gap-5"),
  amount: cn("flex items-baseline justify-between gap-4 border-2 border-black px-4 py-3"),
  amountLabel: cn("text-[12px] font-bold uppercase tracking-wide"),
  amountValue: cn("font-code text-2xl font-bold tabular-nums"),
  facts: cn("grid grid-cols-2 gap-x-8 gap-y-3"),
  fact: cn("flex break-inside-avoid flex-col gap-0.5 border-b border-neutral-300 pb-1.5"),
  wide: cn("col-span-2"),
  label: cn("text-[10px] font-bold uppercase tracking-wide text-neutral-600"),
  value: cn("text-[12.5px]"),
};

interface FactProps {
  label: string;
  value: string | null;
  wide?: boolean;
}

function Fact({ label, value, wide = false }: FactProps) {
  return (
    <div
      className={cn(voucherDocumentMovementsPrint.fact, wide && voucherDocumentMovementsPrint.wide)}
    >
      <dt className={voucherDocumentMovementsPrint.label}>{label}</dt>
      <dd className={voucherDocumentMovementsPrint.value}>{value ?? NO_VALUE}</dd>
    </div>
  );
}

function describeBacking(entry: CashVoucherEntryDto): string | null {
  const type = entry.documentType ? DOCUMENT_TYPE_LABELS[entry.documentType] : null;
  const status = entry.documentStatus ? DOCUMENT_STATUS_LABELS[entry.documentStatus] : null;
  const summary = [type, entry.documentNumber].filter(Boolean).join(" ");
  const detail = [summary, status].filter(Boolean).join(" · ");
  return detail === "" ? null : detail;
}

function describePayment(entry: CashVoucherEntryDto): string | null {
  const method = entry.paymentMethod ? PAYMENT_METHOD_LABELS[entry.paymentMethod] : null;
  return [method, entry.paymentReference].filter(Boolean).join(" · ") || null;
}

interface VoucherDocumentProps {
  entry: CashVoucherEntryDto;
}

/** The cash voucher of one income or expense: who, what, how it was paid and what backs it. */
export function VoucherDocument({ entry }: VoucherDocumentProps) {
  const isExpense = entry.direction === "out";
  const counterparty = [entry.counterpartyName, entry.counterpartyTaxId]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className={voucherDocumentMovementsPrint.container}>
      <div className={voucherDocumentMovementsPrint.amount}>
        <span className={voucherDocumentMovementsPrint.amountLabel}>
          {MOVEMENT_KIND_LABELS[entry.kind]}
        </span>
        <span className={voucherDocumentMovementsPrint.amountValue}>
          {formatMoney(entry.amount, entry.currency)}
        </span>
      </div>
      <dl className={voucherDocumentMovementsPrint.facts}>
        <Fact label="Fecha" value={formatPlatformDate(entry.operationDate)} />
        <Fact label="Comprobante N.º" value={entry.code} />
        <Fact
          label={isExpense ? "Pagado a" : "Recibido de"}
          value={counterparty || null}
          wide={true}
        />
        <Fact label="Concepto" value={entry.concept} wide={true} />
        {entry.description ? <Fact label="Detalle" value={entry.description} wide={true} /> : null}
        <Fact label="Cuenta" value={entry.accountName} />
        <Fact label="Fondo" value={entry.fundName} />
        <Fact label="Rubro" value={entry.categoryName} />
        <Fact label="Medio de pago" value={describePayment(entry)} />
        <Fact label="Respaldo" value={describeBacking(entry)} />
        {isExpense ? (
          <Fact label="A nombre de la iglesia" value={entry.billedToOrganization ? "Sí" : "No"} />
        ) : null}
        {entry.documentNote ? (
          <Fact label="Nota del respaldo" value={entry.documentNote} wide={true} />
        ) : null}
        <Fact label="Registrado por" value={entry.createdByName} />
        <Fact label="Firmó el comprobante" value={entry.signedByName} />
      </dl>
    </div>
  );
}

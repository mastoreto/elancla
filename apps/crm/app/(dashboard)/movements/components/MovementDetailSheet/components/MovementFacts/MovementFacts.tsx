import type { MovementDetailDto } from "@ancla/contracts";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { formatMoney } from "@/lib/treasury/formatMoney";
import {
  DOCUMENT_STATUS_LABELS,
  DOCUMENT_TYPE_LABELS,
  MOVEMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";
import { FactRow } from "../FactRow";

const LONG_DATE = "d 'de' MMMM 'de' yyyy";
const DATE_TIME = "d MMM yyyy, HH:mm";

const movementFactsMovementsPage = {
  list: cn("grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2"),
  wide: cn("sm:col-span-2"),
  amount: cn("text-lg font-bold tabular-nums"),
  income: cn("text-[var(--vida)]"),
  expense: cn("text-primary"),
  muted: cn("text-[var(--tinta-apagada)]"),
  voidReason: cn("rounded-2xl bg-secondary px-4 py-3 text-[13px] text-[var(--tinta-suave)]"),
};

interface MovementFactsProps {
  detail: MovementDetailDto;
  generalFundId: string | null;
}

const orDash = (value: string | null): string => value ?? "—";

function documentSummary(detail: MovementDetailDto): string {
  const type = detail.documentType ? DOCUMENT_TYPE_LABELS[detail.documentType] : null;
  const parts = [type, detail.documentNumber].filter(Boolean).join(" ");
  const status = detail.documentStatus ? DOCUMENT_STATUS_LABELS[detail.documentStatus] : null;
  return [parts || null, status].filter(Boolean).join(" · ") || "—";
}

/** Every field of one entry, read-only. */
export function MovementFacts({ detail, generalFundId }: MovementFactsProps) {
  const isIncome = detail.direction === "in";
  const isLedger = detail.kind === "income" || detail.kind === "expense";
  const isTransfer = detail.kind === "account_transfer" || detail.kind === "fund_transfer";
  const amountTone = isTransfer
    ? movementFactsMovementsPage.muted
    : isIncome
      ? movementFactsMovementsPage.income
      : movementFactsMovementsPage.expense;

  return (
    <dl className={movementFactsMovementsPage.list}>
      <FactRow label="Tipo">{MOVEMENT_KIND_LABELS[detail.kind]}</FactRow>
      <FactRow label="Monto">
        <span className={cn(movementFactsMovementsPage.amount, amountTone)}>
          {isIncome ? "+ " : "− "}
          {formatMoney(detail.amount, detail.currency)}
        </span>
      </FactRow>
      <FactRow label="Fecha de la operación">
        {format(parseISO(detail.operationDate), LONG_DATE, { locale: es })}
        {detail.scheduled ? " (programado)" : ""}
      </FactRow>
      <FactRow label="Registrado">
        {format(new Date(detail.createdAt), DATE_TIME, { locale: es })}
        {detail.createdByName ? ` · ${detail.createdByName}` : ""}
      </FactRow>
      <FactRow label="Cuenta">{detail.accountName}</FactRow>
      <FactRow label="Fondo">
        {detail.fundId === generalFundId ? `${detail.fundName} (por defecto)` : detail.fundName}
      </FactRow>
      {isLedger ? (
        <>
          <FactRow label="Rubro">{orDash(detail.categoryName)}</FactRow>
          <FactRow label={detail.kind === "expense" ? "Pagado a" : "Recibido de"}>
            {orDash(detail.counterpartyName)}
            {detail.counterpartyTaxId ? ` · ${detail.counterpartyTaxId}` : ""}
          </FactRow>
          <FactRow label="Medio de pago">
            {detail.paymentMethod ? PAYMENT_METHOD_LABELS[detail.paymentMethod] : "—"}
            {detail.paymentReference ? ` · ${detail.paymentReference}` : ""}
          </FactRow>
          <FactRow label="Respaldo">{documentSummary(detail)}</FactRow>
          {detail.documentNote ? (
            <FactRow label="Por qué está pendiente">{detail.documentNote}</FactRow>
          ) : null}
          {detail.documentType === "invoice" ? (
            <FactRow label="Factura">
              {detail.billedToOrganization ? "Con el RUT de la iglesia" : "Consumidor final"}
            </FactRow>
          ) : null}
          {detail.signedByName ? <FactRow label="Firmó">{detail.signedByName}</FactRow> : null}
          {detail.kind === "expense" ? (
            <FactRow label="Presupuesto">
              {detail.budgetApproved ? "Contra presupuesto aprobado" : "Sin presupuesto aprobado"}
            </FactRow>
          ) : null}
          {detail.isConfidential ? <FactRow label="Ofrenda">Designada confidencial</FactRow> : null}
          {detail.designationNoteHidden ? (
            <FactRow label="Comentario de la ofrenda">
              <span className={movementFactsMovementsPage.muted}>
                Reservado: tu rol no lo puede leer.
              </span>
            </FactRow>
          ) : null}
          {detail.designationNote ? (
            <FactRow label="Comentario de la ofrenda">{detail.designationNote}</FactRow>
          ) : null}
        </>
      ) : null}
      {detail.description ? (
        <div className={movementFactsMovementsPage.wide}>
          <FactRow label="Descripción">{detail.description}</FactRow>
        </div>
      ) : null}
      {detail.voidReason ? (
        <p className={cn(movementFactsMovementsPage.voidReason, movementFactsMovementsPage.wide)}>
          Anulado
          {detail.voidedAt
            ? ` el ${format(new Date(detail.voidedAt), DATE_TIME, { locale: es })}`
            : ""}
          : {detail.voidReason}
        </p>
      ) : null}
    </dl>
  );
}

import type { MovementDetailDto } from "@ancla/contracts";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  DOCUMENT_STATUS_LABELS,
  DOCUMENT_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";
import { FactGroup } from "../FactGroup";
import { FactRow } from "../FactRow";

const LONG_DATE = "d 'de' MMMM 'de' yyyy";
const DATE_TIME = "d MMM yyyy, HH:mm";

const movementFactsMovementsPage = {
  facts: cn("flex flex-col gap-5"),
  muted: cn("font-normal text-[var(--tinta-apagada)]"),
  description: cn("font-normal leading-relaxed whitespace-pre-line"),
  voidReason: cn(
    "rounded-2xl bg-(--granada-50) px-4 py-3 text-[13.5px] leading-normal text-foreground",
  ),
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

/** Where and when: the facts every entry has. */
function OperationFacts({ detail, generalFundId }: MovementFactsProps) {
  return (
    <FactGroup title="Operación">
      <FactRow label="Fecha de la operación">
        {format(parseISO(detail.operationDate), LONG_DATE, { locale: es })}
        {detail.scheduled ? " (programado)" : ""}
      </FactRow>
      <FactRow label="Cuenta">{detail.accountName}</FactRow>
      <FactRow label="Fondo">
        {detail.fundId === generalFundId ? `${detail.fundName} (por defecto)` : detail.fundName}
      </FactRow>
      <FactRow label="Registrado">
        {format(new Date(detail.createdAt), DATE_TIME, { locale: es })}
        {detail.createdByName ? ` · ${detail.createdByName}` : ""}
      </FactRow>
      {detail.description ? (
        <FactRow label="Descripción" wide={true}>
          <span className={movementFactsMovementsPage.description}>{detail.description}</span>
        </FactRow>
      ) : null}
    </FactGroup>
  );
}

/** Who was paid or gave, how, and against which budget. */
function PaymentFacts({ detail }: Pick<MovementFactsProps, "detail">) {
  return (
    <FactGroup title="Pago">
      <FactRow label="Rubro">{orDash(detail.categoryName)}</FactRow>
      <FactRow label={detail.kind === "expense" ? "Pagado a" : "Recibido de"}>
        {orDash(detail.counterpartyName)}
        {detail.counterpartyTaxId ? ` · ${detail.counterpartyTaxId}` : ""}
      </FactRow>
      <FactRow label="Medio de pago">
        {detail.paymentMethod ? PAYMENT_METHOD_LABELS[detail.paymentMethod] : "—"}
        {detail.paymentReference ? ` · ${detail.paymentReference}` : ""}
      </FactRow>
      {detail.kind === "expense" ? (
        <FactRow label="Presupuesto">
          {detail.budgetApproved ? "Contra presupuesto aprobado" : "Sin presupuesto aprobado"}
        </FactRow>
      ) : null}
      {detail.isConfidential ? <FactRow label="Ofrenda">Designada confidencial</FactRow> : null}
      {detail.designationNoteHidden ? (
        <FactRow label="Comentario de la ofrenda" wide={true}>
          <span className={movementFactsMovementsPage.muted}>
            Reservado: tu rol no lo puede leer.
          </span>
        </FactRow>
      ) : null}
      {detail.designationNote ? (
        <FactRow label="Comentario de la ofrenda" wide={true}>
          {detail.designationNote}
        </FactRow>
      ) : null}
    </FactGroup>
  );
}

/** The paper behind the entry: what it is and who signed it. */
function DocumentFacts({ detail }: Pick<MovementFactsProps, "detail">) {
  return (
    <FactGroup title="Respaldo">
      <FactRow label="Documento">{documentSummary(detail)}</FactRow>
      {detail.documentType === "invoice" ? (
        <FactRow label="Factura">
          {detail.billedToOrganization ? "Con el RUT de la iglesia" : "Consumidor final"}
        </FactRow>
      ) : null}
      {detail.signedByName ? <FactRow label="Firmó">{detail.signedByName}</FactRow> : null}
      {detail.documentNote ? (
        <FactRow label="Por qué está pendiente" wide={true}>
          {detail.documentNote}
        </FactRow>
      ) : null}
    </FactGroup>
  );
}

/** Every field of one entry, read-only, in blocks; the amount heads the panel. */
export function MovementFacts({ detail, generalFundId }: MovementFactsProps) {
  const isLedger = detail.kind === "income" || detail.kind === "expense";

  return (
    <div className={movementFactsMovementsPage.facts}>
      {detail.voidReason ? (
        <p className={movementFactsMovementsPage.voidReason}>
          Anulado
          {detail.voidedAt
            ? ` el ${format(new Date(detail.voidedAt), DATE_TIME, { locale: es })}`
            : ""}
          : {detail.voidReason}
        </p>
      ) : null}
      <OperationFacts detail={detail} generalFundId={generalFundId} />
      {isLedger ? <PaymentFacts detail={detail} /> : null}
      {isLedger ? <DocumentFacts detail={detail} /> : null}
    </div>
  );
}

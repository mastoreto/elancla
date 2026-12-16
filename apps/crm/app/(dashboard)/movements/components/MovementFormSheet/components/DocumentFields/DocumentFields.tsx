import {
  MOVEMENT_DOCUMENT_STATUSES,
  MOVEMENT_DOCUMENT_TYPES,
  type MovementDocumentStatusValue,
  type MovementDocumentTypeValue,
} from "@ancla/contracts";
import {
  BoardFormRow,
  BoardInput,
  BoardSelect,
  BoardSwitchRow,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { DOCUMENT_STATUS_LABELS, DOCUMENT_TYPE_LABELS } from "@/lib/treasury/treasuryLabels";
import { AUTO_STATUS_OPTION, NONE_OPTION } from "../../../../utils/createMovementForm";

const TYPE_OPTIONS = [
  { value: NONE_OPTION, label: "Sin comprobante" },
  ...MOVEMENT_DOCUMENT_TYPES.map((type) => ({ value: type, label: DOCUMENT_TYPE_LABELS[type] })),
];
const STATUS_OPTIONS = [
  { value: AUTO_STATUS_OPTION, label: "Según tenga tipo y número" },
  ...MOVEMENT_DOCUMENT_STATUSES.map((status) => ({
    value: status,
    label: DOCUMENT_STATUS_LABELS[status],
  })),
];

export interface DocumentFieldValues {
  documentType: MovementDocumentTypeValue | typeof NONE_OPTION;
  documentNumber: string;
  documentStatus: MovementDocumentStatusValue | typeof AUTO_STATUS_OPTION;
  documentNote: string;
  billedToOrganization: boolean;
  signedByName: string;
}

interface DocumentFieldsProps {
  idPrefix: string;
  values: DocumentFieldValues;
  onChange: (changes: Partial<DocumentFieldValues>) => void;
}

/** The backing of a movement (D-69): what it is, its number, whether it was handed in and who signed. */
export function DocumentFields({ idPrefix, values, onChange }: DocumentFieldsProps) {
  const isCashVoucher = values.documentType === "cash_voucher";
  return (
    <>
      <BoardFormRow>
        <BoardSelect
          id={`${idPrefix}-document-type`}
          label="Comprobante"
          onValueChange={(type) =>
            onChange({ documentType: type as DocumentFieldValues["documentType"] })
          }
          options={TYPE_OPTIONS}
          value={values.documentType}
        />
        <BoardInput
          id={`${idPrefix}-document-number`}
          label="Número"
          onChange={(event) => onChange({ documentNumber: event.target.value })}
          value={values.documentNumber}
        />
      </BoardFormRow>
      <BoardSelect
        hint="Pendiente: el egreso aparece en la lista de la Comisión Fiscal."
        id={`${idPrefix}-document-status`}
        label="Estado del respaldo"
        onValueChange={(status) =>
          onChange({ documentStatus: status as DocumentFieldValues["documentStatus"] })
        }
        options={STATUS_OPTIONS}
        value={values.documentStatus}
      />
      {values.documentStatus === "pending" ? (
        <BoardTextarea
          id={`${idPrefix}-document-note`}
          label="Por qué está pendiente"
          onChange={(event) => onChange({ documentNote: event.target.value })}
          value={values.documentNote}
        />
      ) : null}
      {values.documentType === "invoice" ? (
        <BoardSwitchRow
          checked={values.billedToOrganization}
          hint="Si no, es una factura de consumidor final."
          onCheckedChange={(checked) => onChange({ billedToOrganization: checked })}
          title="La factura lleva el RUT de la iglesia"
        />
      ) : null}
      {isCashVoucher ? (
        <BoardInput
          hint="Quien firmó el comprobante de caja, distinto de la tesorera."
          id={`${idPrefix}-signed-by`}
          label="Firmó"
          onChange={(event) => onChange({ signedByName: event.target.value })}
          value={values.signedByName}
        />
      ) : null}
    </>
  );
}

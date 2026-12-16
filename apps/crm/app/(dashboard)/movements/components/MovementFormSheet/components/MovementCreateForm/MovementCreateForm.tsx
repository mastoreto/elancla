"use client";

import {
  IDEMPOTENCY_KEY_HEADER,
  type MediaFileDto,
  MOVEMENT_PAYMENT_METHODS,
  type MovementDetailDto,
  PERMISSIONS,
  type TreasuryAccountDto,
} from "@ancla/contracts";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Layers, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardDateInput } from "@/components/dashboard/board/board-date-input";
import {
  BoardFormDivider,
  BoardFormFooter,
  BoardFormRow,
  BoardFormSection,
  BoardInput,
  BoardSelect,
  BoardSwitchRow,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { SegmentedToggle } from "@/components/dashboard/board/segmented-toggle";
import { useIdempotencyKeys } from "@/hooks/useIdempotencyKeys";
import { useTreasuryRequest } from "@/hooks/useTreasuryRequest";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { PAYMENT_METHOD_LABELS } from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";
import { useInlineCategory } from "../../../../hooks/useInlineCategory";
import type { MovementsLookups } from "../../../../types";
import {
  type CreatableKind,
  type CreateMovementFormValues,
  hasFormErrors,
  isTransfer,
  NONE_OPTION,
  toCreateMovementBody,
  validateCreateValues,
} from "../../../../utils/createMovementForm";
import { fundOptions } from "../../../../utils/fundOptions";
import { MovementFileUploader } from "../../../MovementFileUploader";
import { CategoryField } from "../CategoryField";
import { DocumentFields } from "../DocumentFields";

const KIND_OPTIONS = [
  { value: "income", label: "Ingreso", icon: ArrowDownToLine },
  { value: "expense", label: "Egreso", icon: ArrowUpFromLine },
  { value: "account_transfer", label: "Entre cuentas", icon: ArrowLeftRight },
  { value: "fund_transfer", label: "Entre fondos", icon: Layers },
] as const;

const PAYMENT_OPTIONS = [
  { value: NONE_OPTION, label: "Sin indicar" },
  ...MOVEMENT_PAYMENT_METHODS.map((method) => ({
    value: method,
    label: PAYMENT_METHOD_LABELS[method],
  })),
];

const movementCreateFormMovementsPage = {
  container: cn("flex flex-col gap-4"),
  files: cn("flex flex-col gap-2"),
  fileList: cn("flex flex-col gap-1.5"),
  file: cn("flex items-center justify-between gap-2 rounded-xl bg-secondary px-3 py-2 text-[13px]"),
  fileName: cn("min-w-0 truncate"),
  removeIcon: cn("size-3.5"),
  removeButton: cn("rounded-full p-1 hover:bg-card"),
  notice: cn("rounded-2xl bg-[var(--oro-50)] px-4 py-3 text-[13px] text-[var(--tinta-suave)]"),
};

interface UploadedFile {
  id: string;
  name: string;
}

interface MovementCreateFormProps {
  initialValues: CreateMovementFormValues;
  lookups: MovementsLookups;
  onDone: () => void;
}

const accountLabel = (account: TreasuryAccountDto): string =>
  `${account.name} · ${account.currency}`;

/** Registers an income, an expense or a transfer; the fields follow the kind chosen. */
export function MovementCreateForm({ initialValues, lookups, onDone }: MovementCreateFormProps) {
  const access = useAccess();
  const { busy, run } = useTreasuryRequest();
  const keys = useIdempotencyKeys();
  const [values, setValues] = useState(initialValues);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [showErrors, setShowErrors] = useState(false);
  const categoryType = values.kind === "expense" ? "expense" : "income";
  const inlineCategory = useInlineCategory(categoryType, run);

  const accounts = lookups.accounts.filter((account) => account.archivedAt === null);
  const funds = fundOptions(lookups.funds);
  const errors = validateCreateValues(values, lookups.accounts);
  const sourceAccount = accounts.find((account) => account.id === values.accountId);
  const targetAccounts = accounts.filter(
    (account) => account.id !== values.accountId && account.currency === sourceAccount?.currency,
  );
  const set = <Field extends keyof CreateMovementFormValues>(
    field: Field,
    value: CreateMovementFormValues[Field],
  ) => setValues((previous) => ({ ...previous, [field]: value }));
  const visible = (field: keyof CreateMovementFormValues): string | undefined =>
    showErrors ? errors[field] : undefined;
  const ledger = !isTransfer(values.kind);

  function changeKind(kind: CreatableKind): void {
    // A category belongs to one type: leaving the type it was picked for clears the choice.
    setValues((previous) => ({
      ...previous,
      kind,
      categoryId: NONE_OPTION,
      newCategoryName: "",
    }));
  }

  async function submit(): Promise<void> {
    if (hasFormErrors(errors)) {
      setShowErrors(true);
      toast.error("Revisa los campos marcados.");
      return;
    }
    const categoryId = ledger
      ? await inlineCategory.resolve(values.categoryId, values.newCategoryName)
      : NONE_OPTION;
    if (categoryId === undefined) return;
    const body = toCreateMovementBody(values, {
      categoryId,
      attachmentMediaFileIds: files.map((file) => file.id),
    });
    const response = await run(
      () =>
        treasuryApiClient.treasury.movements.$post(
          { json: body },
          { headers: { [IDEMPOTENCY_KEY_HEADER]: keys.keyFor(body) } },
        ),
      null,
    );
    if (!response) return;
    const created = (await response.json()) as MovementDetailDto;
    toast.success(`Movimiento ${created.code} registrado`);
    onDone();
  }

  const addFile = (file: MediaFileDto): void =>
    setFiles((previous) => [...previous, { id: file.id, name: file.originalName }]);

  return (
    <form
      className={movementCreateFormMovementsPage.container}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <SegmentedToggle
        label="Tipo de movimiento"
        onValueChange={changeKind}
        options={[...KIND_OPTIONS]}
        value={values.kind}
      />
      <BoardFormSection>
        <BoardFormRow>
          <BoardDateInput
            error={visible("operationDate")}
            id="movement-date"
            label="Fecha de la operación"
            mode="date"
            onValueChange={(date) => set("operationDate", date)}
            value={values.operationDate}
          />
          <BoardInput
            error={visible("amount")}
            hint={sourceAccount ? `En ${sourceAccount.currency}.` : undefined}
            id="movement-amount"
            inputMode="decimal"
            label="Monto"
            onChange={(event) => set("amount", event.target.value)}
            value={values.amount}
          />
        </BoardFormRow>
        <BoardSelect
          error={visible("accountId")}
          id="movement-account"
          label={values.kind === "account_transfer" ? "Cuenta de origen" : "Cuenta"}
          onValueChange={(accountId) =>
            setValues((previous) => ({ ...previous, accountId, toAccountId: "" }))
          }
          options={accounts.map((account) => ({ value: account.id, label: accountLabel(account) }))}
          placeholder="Elige una cuenta"
          value={values.accountId}
        />
        {values.kind === "account_transfer" ? (
          <BoardSelect
            error={visible("toAccountId")}
            hint="Solo cuentas de la misma moneda: no se convierte."
            id="movement-to-account"
            label="Cuenta de destino"
            onValueChange={(toAccountId) => set("toAccountId", toAccountId)}
            options={targetAccounts.map((account) => ({
              value: account.id,
              label: accountLabel(account),
            }))}
            placeholder="Elige una cuenta"
            value={values.toAccountId}
          />
        ) : null}
        {values.kind === "fund_transfer" ? (
          <BoardFormRow>
            <BoardSelect
              error={visible("fromFundId")}
              id="movement-from-fund"
              label="Fondo de origen"
              onValueChange={(fundId) => set("fromFundId", fundId)}
              options={funds}
              placeholder="Elige un fondo"
              value={values.fromFundId}
            />
            <BoardSelect
              error={visible("toFundId")}
              id="movement-to-fund"
              label="Fondo de destino"
              onValueChange={(fundId) => set("toFundId", fundId)}
              options={funds.filter((fund) => fund.value !== values.fromFundId)}
              placeholder="Elige un fondo"
              value={values.toFundId}
            />
          </BoardFormRow>
        ) : null}
        <BoardInput
          error={visible("concept")}
          id="movement-concept"
          label="Concepto"
          onChange={(event) => set("concept", event.target.value)}
          placeholder={values.kind === "expense" ? "Factura de luz" : "Ofrenda dominical"}
          value={values.concept}
        />
        <BoardTextarea
          id="movement-description"
          label="Descripción"
          onChange={(event) => set("description", event.target.value)}
          value={values.description}
        />
      </BoardFormSection>

      {ledger ? (
        <>
          <BoardFormDivider />
          <BoardFormSection>
            <CategoryField
              canCreate={can(access, PERMISSIONS.categories.create)}
              categories={[...lookups.categories, ...inlineCategory.created]}
              error={visible("categoryId")}
              id="movement-category"
              newName={values.newCategoryName}
              newNameError={visible("newCategoryName")}
              onNewNameChange={(name) => set("newCategoryName", name)}
              onValueChange={(categoryId) => set("categoryId", categoryId)}
              type={categoryType}
              value={values.categoryId}
            />
            <BoardSelect
              hint="Sin elegir otro, va al fondo general."
              id="movement-fund"
              label="Fondo"
              onValueChange={(fundId) => set("fundId", fundId)}
              options={funds}
              value={values.fundId}
            />
            <BoardInput
              error={visible("counterpartyName")}
              hint={values.kind === "expense" ? undefined : "Opcional."}
              id="movement-counterparty"
              label={values.kind === "expense" ? "A quién se pagó" : "De quién viene"}
              onChange={(event) => set("counterpartyName", event.target.value)}
              value={values.counterpartyName}
            />
            <BoardInput
              hint="Opcional."
              id="movement-counterparty-tax-id"
              label="RUT o documento"
              onChange={(event) => set("counterpartyTaxId", event.target.value)}
              value={values.counterpartyTaxId}
            />
            <BoardFormRow>
              <BoardSelect
                id="movement-payment-method"
                label="Medio de pago"
                onValueChange={(method) =>
                  set("paymentMethod", method as CreateMovementFormValues["paymentMethod"])
                }
                options={PAYMENT_OPTIONS}
                value={values.paymentMethod}
              />
              <BoardInput
                id="movement-payment-reference"
                label="Referencia"
                onChange={(event) => set("paymentReference", event.target.value)}
                value={values.paymentReference}
              />
            </BoardFormRow>
          </BoardFormSection>
          <BoardFormDivider />
          <BoardFormSection>
            <DocumentFields
              idPrefix="movement"
              onChange={(changes) => setValues((previous) => ({ ...previous, ...changes }))}
              values={values}
            />
          </BoardFormSection>
        </>
      ) : null}

      {values.kind === "expense" ? (
        <>
          <BoardFormDivider />
          <BoardFormSection>
            <BoardSwitchRow
              checked={values.budgetApproved}
              hint="Un egreso contra un presupuesto ministerial aprobado no necesita votos."
              onCheckedChange={(checked) => set("budgetApproved", checked)}
              title="Contra presupuesto aprobado"
            />
            {values.budgetApproved ? null : (
              <p className={movementCreateFormMovementsPage.notice}>
                Sin presupuesto aprobado, el egreso queda por aprobar y no suma al saldo hasta que
                la directiva junte el quórum. Quien lo registra no vota.
              </p>
            )}
          </BoardFormSection>
        </>
      ) : null}

      {values.kind === "income" ? (
        <>
          <BoardFormDivider />
          <BoardFormSection>
            <BoardSwitchRow
              checked={values.isConfidential}
              hint="Una ofrenda designada con comentario reservado: solo lo lee quien tiene permiso, y cada lectura queda auditada."
              onCheckedChange={(checked) => set("isConfidential", checked)}
              title="Ofrenda designada confidencial"
            />
            <BoardTextarea
              error={visible("designationNote")}
              id="movement-designation-note"
              label="Comentario de la ofrenda"
              onChange={(event) => set("designationNote", event.target.value)}
              value={values.designationNote}
            />
          </BoardFormSection>
        </>
      ) : null}

      <BoardFormDivider />
      <div className={movementCreateFormMovementsPage.files}>
        <MovementFileUploader disabled={busy} onUploaded={addFile} />
        {files.length > 0 ? (
          <ul className={movementCreateFormMovementsPage.fileList}>
            {files.map((file) => (
              <li className={movementCreateFormMovementsPage.file} key={file.id}>
                <span className={movementCreateFormMovementsPage.fileName}>{file.name}</span>
                <button
                  aria-label={`Quitar ${file.name}`}
                  className={movementCreateFormMovementsPage.removeButton}
                  onClick={() =>
                    setFiles((previous) => previous.filter((item) => item.id !== file.id))
                  }
                  type="button"
                >
                  <X aria-hidden="true" className={movementCreateFormMovementsPage.removeIcon} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <BoardFormFooter>
        <BoardButton disabled={busy} onClick={onDone} variant="ghost">
          Cancelar
        </BoardButton>
        <BoardButton disabled={busy} type="submit" variant="primary">
          {busy ? "Guardando…" : "Registrar"}
        </BoardButton>
      </BoardFormFooter>
    </form>
  );
}

"use client";

import {
  type BankDto,
  TREASURY_ACCOUNT_KINDS,
  TREASURY_ACCOUNT_NUMBER_MAX_LENGTH,
  TREASURY_HOLDER_MAX_LENGTH,
  TREASURY_NAME_MAX_LENGTH,
  type TreasuryAccountDto,
} from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  BoardFormFooter,
  BoardFormRow,
  BoardFormSection,
  BoardInput,
  BoardSelect,
} from "@/components/dashboard/board/board-form";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { cn } from "@/lib/utils";
import { ACCOUNT_KIND_LABELS } from "../../../../data/treasury-labels";
import { useTreasuryRequest } from "../../../../hooks/useTreasuryRequest";
import {
  type AccountFormValues,
  hasAccountErrors,
  NEW_BANK_OPTION,
  toAccountFormValues,
  toCreateAccountBody,
  toUpdateAccountBody,
  validateAccountForm,
} from "../../utils/accountFormValues";

const KIND_OPTIONS = TREASURY_ACCOUNT_KINDS.map((kind) => ({
  value: kind,
  label: ACCOUNT_KIND_LABELS[kind],
}));

const treasuryAccountFormSettingsPage = {
  container: cn("flex flex-col gap-3.5"),
};

interface TreasuryAccountFormProps {
  /** `null` creates a new account. */
  account: TreasuryAccountDto | null;
  banks: readonly BankDto[];
  /** Currencies the church has enabled. */
  currencies: readonly string[];
  onDone: () => void;
}

/** Create or edit one treasury account. The kind and the currency are fixed once it exists. */
export function TreasuryAccountForm({
  account,
  banks,
  currencies,
  onDone,
}: TreasuryAccountFormProps) {
  const [values, setValues] = useState(() => toAccountFormValues(account, currencies[0] ?? ""));
  const [createdBanks, setCreatedBanks] = useState<BankDto[]>([]);
  const [showErrors, setShowErrors] = useState(false);
  const { busy, run } = useTreasuryRequest();
  const errors = validateAccountForm(values);
  const isBank = values.kind === "bank";
  const set = <Field extends keyof AccountFormValues>(
    field: Field,
    value: AccountFormValues[Field],
  ) => setValues((previous) => ({ ...previous, [field]: value }));

  const bankOptions = [
    ...[...banks, ...createdBanks].map((bank) => ({
      value: bank.id,
      label: bank.custom ? `${bank.name} (propio)` : bank.name,
    })),
    { value: NEW_BANK_OPTION, label: "Otro banco…" },
  ];
  const currencyOptions = currencies.map((code) => ({ value: code, label: code }));

  /** Creates the typed bank first; resolves to its id, or `null` when it could not be created. */
  async function resolveBankId(): Promise<string | null | undefined> {
    if (!isBank) return null;
    if (values.bankId !== NEW_BANK_OPTION) return values.bankId;
    const response = await run(
      () => treasuryApiClient.treasury.banks.$post({ json: { name: values.newBankName.trim() } }),
      null,
    );
    if (!response) return undefined;
    const bank = (await response.json()) as BankDto;
    setCreatedBanks((previous) => [...previous, bank]);
    setValues((previous) => ({ ...previous, bankId: bank.id, newBankName: "" }));
    return bank.id;
  }

  async function submit(): Promise<void> {
    if (hasAccountErrors(errors)) {
      setShowErrors(true);
      toast.error("Revisa los campos marcados.");
      return;
    }
    const bankId = await resolveBankId();
    if (bankId === undefined) return;
    const response = await run(
      () =>
        account
          ? treasuryApiClient.treasury.accounts[":id"].$patch({
              param: { id: account.id },
              json: toUpdateAccountBody(values, bankId, account.version),
            })
          : treasuryApiClient.treasury.accounts.$post({
              json: toCreateAccountBody(values, bankId),
            }),
      account ? "Cuenta actualizada" : "Cuenta creada",
    );
    if (response) onDone();
  }

  return (
    <form
      className={treasuryAccountFormSettingsPage.container}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <BoardFormSection>
        <BoardFormRow>
          <BoardSelect
            disabled={account !== null}
            hint={account ? "El tipo no se cambia." : undefined}
            id="treasury-account-kind"
            label="Tipo"
            onValueChange={(kind) => set("kind", kind as AccountFormValues["kind"])}
            options={KIND_OPTIONS}
            value={values.kind}
          />
          <BoardSelect
            disabled={account !== null}
            error={showErrors ? errors.currency : undefined}
            hint={account ? "La moneda no se cambia." : undefined}
            id="treasury-account-currency"
            label="Moneda"
            onValueChange={(currency) => set("currency", currency)}
            options={currencyOptions}
            value={values.currency}
          />
        </BoardFormRow>
        <BoardInput
          error={showErrors ? errors.name : undefined}
          id="treasury-account-name"
          label="Nombre"
          maxLength={TREASURY_NAME_MAX_LENGTH}
          onChange={(event) => set("name", event.target.value)}
          placeholder="BROU pesos"
          value={values.name}
        />
        {isBank ? (
          <>
            <BoardSelect
              error={showErrors ? errors.bankId : undefined}
              id="treasury-account-bank"
              label="Banco"
              onValueChange={(bankId) => set("bankId", bankId)}
              options={bankOptions}
              placeholder="Elige un banco"
              value={values.bankId}
            />
            {values.bankId === NEW_BANK_OPTION ? (
              <BoardInput
                error={showErrors ? errors.newBankName : undefined}
                hint="Queda en la lista para las próximas cuentas."
                id="treasury-account-new-bank"
                label="Nombre del banco"
                maxLength={TREASURY_NAME_MAX_LENGTH}
                onChange={(event) => set("newBankName", event.target.value)}
                value={values.newBankName}
              />
            ) : null}
            <BoardInput
              hint="Opcional."
              id="treasury-account-number"
              label="Número de cuenta"
              maxLength={TREASURY_ACCOUNT_NUMBER_MAX_LENGTH}
              onChange={(event) => set("number", event.target.value)}
              placeholder="001234567-00001"
              value={values.number}
            />
          </>
        ) : null}
        <BoardInput
          hint="Opcional."
          id="treasury-account-holder"
          label={isBank ? "Titular" : "Responsable"}
          maxLength={TREASURY_HOLDER_MAX_LENGTH}
          onChange={(event) => set("holder", event.target.value)}
          value={values.holder}
        />
        <BoardInput
          error={showErrors ? errors.openingBalance : undefined}
          hint="Lo que había en la cuenta el día de arranque de la tesorería."
          id="treasury-account-opening-balance"
          inputMode="decimal"
          label="Saldo inicial"
          onChange={(event) => set("openingBalance", event.target.value)}
          value={values.openingBalance}
        />
      </BoardFormSection>
      <BoardFormFooter>
        <BoardButton disabled={busy} onClick={onDone} variant="ghost">
          Cancelar
        </BoardButton>
        <BoardButton disabled={busy} type="submit" variant="primary">
          {busy ? "Guardando…" : "Guardar"}
        </BoardButton>
      </BoardFormFooter>
    </form>
  );
}

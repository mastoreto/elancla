import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const printPeriodFormMovementsPrint = {
  form: cn("flex flex-wrap items-end gap-3 rounded-[22px] bg-card p-4 shadow-(--sombra)"),
  field: cn("flex flex-col gap-1.5 text-[13px] font-bold text-[var(--tinta-suave)]"),
  input: cn("h-10 w-44 rounded-full px-4"),
  select: cn("h-10 w-56 rounded-full border border-input bg-white px-4 text-sm font-normal"),
  hint: cn("basis-full text-[12px] text-muted-foreground"),
  submit: cn("h-10 rounded-full bg-foreground px-5 text-sm font-bold text-white"),
};

export interface PrintAccountOption {
  id: string;
  name: string;
}

interface PrintPeriodFormProps {
  from: string;
  to: string;
  /** The period is mandatory (the book) or optional (the pending list). */
  required: boolean;
  /** When given, the form also asks which account the book covers. */
  accounts?: readonly PrintAccountOption[];
  accountId?: string | undefined;
  /** The longest period the API accepts, in the words of the screen. */
  hint?: string;
}

/** A plain GET form: the chosen period goes to the address and the page reads it on the server. */
export function PrintPeriodForm({
  from,
  to,
  required,
  accounts,
  accountId,
  hint,
}: PrintPeriodFormProps) {
  return (
    <form className={printPeriodFormMovementsPrint.form} method="get">
      <div className={printPeriodFormMovementsPrint.field}>
        <label htmlFor="print-from">Desde</label>
        <Input
          className={printPeriodFormMovementsPrint.input}
          defaultValue={from}
          id="print-from"
          name="from"
          required={required}
          type="date"
        />
      </div>
      <div className={printPeriodFormMovementsPrint.field}>
        <label htmlFor="print-to">Hasta</label>
        <Input
          className={printPeriodFormMovementsPrint.input}
          defaultValue={to}
          id="print-to"
          name="to"
          required={required}
          type="date"
        />
      </div>
      {accounts ? (
        <div className={printPeriodFormMovementsPrint.field}>
          <label htmlFor="print-account">Cuenta</label>
          <select
            className={printPeriodFormMovementsPrint.select}
            defaultValue={accountId ?? ""}
            id="print-account"
            name="accountId"
          >
            <option value="">Todas las cuentas</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <button className={printPeriodFormMovementsPrint.submit} type="submit">
        Ver período
      </button>
      {hint ? <span className={printPeriodFormMovementsPrint.hint}>{hint}</span> : null}
    </form>
  );
}

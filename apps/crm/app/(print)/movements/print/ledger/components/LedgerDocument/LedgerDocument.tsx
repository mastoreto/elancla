import type { LedgerSection, TreasuryLedgerDto } from "@ancla/contracts";
import { cn } from "@/lib/utils";
import { LedgerAccountTable } from "../LedgerAccountTable";
import { LedgerTotalsTable } from "../LedgerTotalsTable";

const SECTION_TITLES: Record<LedgerSection, string> = {
  cash: "Caja (efectivo y caja fuerte)",
  bank: "Bancos",
};

const ledgerDocumentMovementsPrint = {
  section: cn("flex flex-col gap-4"),
  sectionTitle: cn("border-b border-neutral-400 pb-1 font-display text-[15px] font-bold"),
  empty: cn("text-[12px] text-neutral-600"),
  totals: cn("flex flex-col gap-4 break-inside-avoid"),
};

interface LedgerDocumentProps {
  ledger: TreasuryLedgerDto;
}

/** The body of the treasury book: cash, then banks, each account with its movements, then totals. */
export function LedgerDocument({ ledger }: LedgerDocumentProps) {
  if (ledger.sections.length === 0) {
    return (
      <p className={ledgerDocumentMovementsPrint.empty}>
        No hay cuentas de caja ni de banco para este período.
      </p>
    );
  }
  return (
    <>
      {ledger.sections.map((section) => (
        <section className={ledgerDocumentMovementsPrint.section} key={section.section}>
          <h2 className={ledgerDocumentMovementsPrint.sectionTitle}>
            {SECTION_TITLES[section.section]}
          </h2>
          {section.accounts.map((account) => (
            <LedgerAccountTable account={account} key={account.accountId} />
          ))}
          <LedgerTotalsTable
            title={`Total de ${SECTION_TITLES[section.section].toLowerCase()}`}
            totals={section.totals}
          />
        </section>
      ))}
      {ledger.sections.length > 1 ? (
        <div className={ledgerDocumentMovementsPrint.totals}>
          <LedgerTotalsTable title="Total general" totals={ledger.totals} />
        </div>
      ) : null}
    </>
  );
}

import { cn } from "@/lib/utils";

const SIGNERS = ["Tesorero", "Presidente"] as const;

const printSignaturesMovementsPrint = {
  container: cn("mt-12 grid grid-cols-2 gap-16 break-inside-avoid"),
  signer: cn("flex flex-col gap-1 border-t border-black pt-1.5"),
  role: cn("text-[11px] font-bold"),
  hint: cn("text-[10px] text-neutral-500"),
};

/** The two hand-signature lines of the documents (D-69); the signatures are never stored. */
export function PrintSignatures() {
  return (
    <div className={printSignaturesMovementsPrint.container}>
      {SIGNERS.map((role) => (
        <div className={printSignaturesMovementsPrint.signer} key={role}>
          <span className={printSignaturesMovementsPrint.role}>{role}</span>
          <span className={printSignaturesMovementsPrint.hint}>Firma y aclaración</span>
        </div>
      ))}
    </div>
  );
}

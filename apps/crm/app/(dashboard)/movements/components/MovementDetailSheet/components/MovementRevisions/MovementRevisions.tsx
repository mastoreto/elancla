import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import type { RevisionWithChanges } from "../../../../utils";

const DATE_TIME = "d MMM yyyy, HH:mm";

const movementRevisionsMovementsPage = {
  list: cn("flex flex-col gap-2.5"),
  revision: cn("flex flex-col gap-1.5 rounded-2xl bg-secondary px-4 py-3 text-[13px]"),
  head: cn("flex flex-wrap items-center gap-x-2 text-[12px] text-[var(--tinta-apagada)]"),
  who: cn("font-bold text-foreground"),
  reason: cn("text-[13.5px]"),
  changes: cn("flex flex-col gap-0.5 text-[var(--tinta-suave)]"),
  was: cn("line-through"),
  empty: cn("text-[13.5px] text-[var(--tinta-apagada)]"),
};

interface MovementRevisionsProps {
  revisions: readonly RevisionWithChanges[];
}

/** The edits of an entry, newest first: who, when, why and what each one changed (RF-05). */
export function MovementRevisions({ revisions }: MovementRevisionsProps) {
  if (revisions.length === 0) {
    return <p className={movementRevisionsMovementsPage.empty}>Nunca se editó.</p>;
  }
  return (
    <ul className={movementRevisionsMovementsPage.list} data-testid="movement-revisions">
      {revisions.map(({ revision, changes }) => (
        <li className={movementRevisionsMovementsPage.revision} key={revision.id}>
          <span className={movementRevisionsMovementsPage.head}>
            <span className={movementRevisionsMovementsPage.who}>
              {revision.editedByName ?? "Alguien"}
            </span>
            {format(new Date(revision.createdAt), DATE_TIME, { locale: es })}
          </span>
          <span className={movementRevisionsMovementsPage.reason}>{revision.reason}</span>
          <ul className={movementRevisionsMovementsPage.changes}>
            {changes.map((change) => (
              <li key={change.label}>
                {change.label}:{" "}
                <span className={movementRevisionsMovementsPage.was}>{change.before}</span>
                {" → "}
                {change.after}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

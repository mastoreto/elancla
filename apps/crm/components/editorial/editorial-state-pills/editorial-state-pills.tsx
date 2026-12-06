import type { EditorialStateDto } from "@ancla/contracts";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { cn } from "@/lib/utils";
import { stateLabel, stateTone } from "../editorial-status-bar";

const editorialStatePillsEditorial = {
  container: cn("flex flex-wrap items-center gap-1.5"),
};

interface EditorialStatePillsProps {
  live: { state: EditorialStateDto } | null;
  working: { state: EditorialStateDto } | null;
}

/** Where a content stands: its live state, the version in progress, or "Borrador" with neither. */
export function EditorialStatePills({ live, working }: EditorialStatePillsProps) {
  return (
    <span className={editorialStatePillsEditorial.container}>
      {live ? <StatusPill tone={stateTone(live.state)}>{stateLabel(live.state)}</StatusPill> : null}
      {working ? (
        <StatusPill tone={stateTone(working.state)}>
          {live ? `Nueva versión: ${stateLabel(working.state)}` : stateLabel(working.state)}
        </StatusPill>
      ) : null}
      {live || working ? null : <StatusPill tone="ink">Borrador</StatusPill>}
    </span>
  );
}

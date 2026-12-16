import type { MovementDto } from "@ancla/contracts";
import type { StatusPillTone } from "@/components/dashboard/board/status-pill";

export interface MovementStatusLabel {
  label: string;
  tone: StatusPillTone;
}

type StatusFields = Pick<
  MovementDto,
  "status" | "voided" | "voidsMovementId" | "scheduled" | "kind"
>;

/** What the list says about an entry: its status plus the cases the status alone does not tell. */
export function describeMovementStatus(movement: StatusFields): MovementStatusLabel {
  if (movement.status === "voided" || movement.voided) return { label: "Anulado", tone: "ink" };
  if (movement.voidsMovementId) return { label: "Contra-asiento", tone: "ink" };
  if (movement.status === "pending_approval") return { label: "Por aprobar", tone: "gold" };
  if (movement.status === "rejected") return { label: "Rechazado", tone: "rose" };
  if (movement.scheduled) return { label: "Programado", tone: "gold" };
  return { label: "Registrado", tone: "green" };
}

/** Whether the entry adds to or takes from the balances today (the opposite of the greyed rows). */
export function movementCounts(movement: Pick<MovementDto, "status" | "scheduled">): boolean {
  return movement.status === "posted" && !movement.scheduled;
}

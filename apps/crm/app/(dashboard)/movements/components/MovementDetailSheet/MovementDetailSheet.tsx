"use client";

import { type MovementDetailDto, type MovementDto, PERMISSIONS } from "@ancla/contracts";
import { Lock, PencilLine, Printer } from "lucide-react";
import Link from "next/link";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardFormSheet } from "@/components/dashboard/board/board-form-sheet";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { voucherPrintHref } from "@/lib/treasury/treasuryPrintHrefs";
import { cn } from "@/lib/utils";
import type { MovementsLookups, MovementsView } from "../../types";
import {
  acceptsAttachments,
  buildMovementsHref,
  type ClosedPeriods,
  canVoteOnMovement,
  describeRevisions,
  hasCashVoucher,
  isInClosedPeriod,
  isMovementEditable,
  isMovementVoidable,
} from "../../utils";
import { MovementAttachments } from "./components/MovementAttachments";
import { MovementFacts } from "./components/MovementFacts";
import { MovementRevisions } from "./components/MovementRevisions";
import { MovementSummary } from "./components/MovementSummary";
import { MovementVoidDialog } from "./components/MovementVoidDialog";
import { MovementVotes } from "./components/MovementVotes";

const movementDetailSheetMovementsPage = {
  body: cn("flex flex-col gap-6"),
  // A hairline between the sections keeps the panel from reading as one flat list.
  section: cn("flex flex-col gap-3 border-t border-border pt-5"),
  heading: cn("font-display text-[17px] font-medium tracking-tight"),
  linked: cn("flex flex-col gap-1.5 text-[13.5px]"),
  linkedItem: cn("font-bold text-primary underline-offset-4 hover:underline"),
  icon: cn("size-4"),
  lockedNotice: cn(
    "flex items-start gap-2.5 rounded-[18px] bg-secondary px-4 py-3.5 text-[13px] leading-normal text-[var(--tinta-suave)]",
  ),
  lockedIcon: cn("mt-0.5 size-4 shrink-0"),
};

interface MovementDetailSheetProps {
  /** `null` keeps the panel closed. */
  detail: MovementDetailDto | null;
  view: MovementsView;
  lookups: MovementsLookups;
  generalFundId: string | null;
  currentUserId: string | null;
  /** The closed months: an entry dated in one only shows, it does not change. */
  closedPeriods: ClosedPeriods;
  onClose: () => void;
  onEdit: (detail: MovementDetailDto) => void;
}

const LINKED_LABELS = {
  transfer: "Otra pata de la transferencia",
  cancelled: "Contra-asiento",
  cancels: "Anula a",
} as const;

function linkedLabel(detail: MovementDetailDto, linked: MovementDto): string {
  if (linked.id === detail.voidsMovementId) return LINKED_LABELS.cancels;
  if (linked.voidsMovementId === detail.id) return LINKED_LABELS.cancelled;
  return LINKED_LABELS.transfer;
}

/** One entry in full: its fields, votes, files and history, with the actions its state allows. */
export function MovementDetailSheet({
  detail,
  view,
  lookups,
  generalFundId,
  currentUserId,
  closedPeriods,
  onClose,
  onEdit,
}: MovementDetailSheetProps) {
  const access = useAccess();
  if (detail === null) return null;
  const showVotes = detail.status === "pending_approval" || detail.approvals.length > 0;
  const names = {
    category: (id: string) => lookups.categories.find((item) => item.id === id)?.name ?? "—",
    fund: (id: string) => lookups.funds.find((item) => item.id === id)?.name ?? "—",
  };
  const locked = isInClosedPeriod(closedPeriods, detail.operationDate);
  const canEdit = can(access, PERMISSIONS.movements.edit) && !locked;
  const showEdit = canEdit && isMovementEditable(detail);
  const showPrint = can(access, PERMISSIONS.reports.export) && hasCashVoucher(detail);
  const showVoid = !locked && can(access, PERMISSIONS.movements.void) && isMovementVoidable(detail);

  return (
    <BoardFormSheet
      description={detail.code}
      onClose={onClose}
      open={true}
      title={detail.concept}
      width="wide"
    >
      <div className={movementDetailSheetMovementsPage.body} data-testid="movement-detail">
        <MovementSummary
          actions={
            showEdit || showPrint || showVoid ? (
              <>
                {showEdit ? (
                  <BoardButton onClick={() => onEdit(detail)} variant="soft">
                    <PencilLine
                      aria-hidden="true"
                      className={movementDetailSheetMovementsPage.icon}
                    />
                    Editar
                  </BoardButton>
                ) : null}
                {showPrint ? (
                  <BoardButton href={voucherPrintHref(detail.id)} prefetch={false} variant="soft">
                    <Printer aria-hidden="true" className={movementDetailSheetMovementsPage.icon} />
                    Imprimir comprobante
                  </BoardButton>
                ) : null}
                {showVoid ? <MovementVoidDialog detail={detail} /> : null}
              </>
            ) : null
          }
          detail={detail}
        />

        {locked ? (
          <p
            className={movementDetailSheetMovementsPage.lockedNotice}
            data-testid="movement-locked"
          >
            <Lock aria-hidden="true" className={movementDetailSheetMovementsPage.lockedIcon} />
            <span>
              El mes de este movimiento está cerrado: no se edita, anula ni vota. La directiva puede
              reabrirlo en Configuración › Tesorería.
            </span>
          </p>
        ) : null}

        <MovementFacts detail={detail} generalFundId={generalFundId} />

        {detail.linked.length > 0 ? (
          <section className={movementDetailSheetMovementsPage.section}>
            <h3 className={movementDetailSheetMovementsPage.heading}>Asientos vinculados</h3>
            <ul className={movementDetailSheetMovementsPage.linked}>
              {detail.linked.map((linked) => (
                <li key={linked.id}>
                  {linkedLabel(detail, linked)}:{" "}
                  <Link
                    className={movementDetailSheetMovementsPage.linkedItem}
                    href={buildMovementsHref({ ...view, detailId: linked.id })}
                    scroll={false}
                  >
                    {linked.code}
                  </Link>{" "}
                  · {linked.accountName}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {showVotes ? (
          <section className={movementDetailSheetMovementsPage.section}>
            <h3 className={movementDetailSheetMovementsPage.heading}>Votos de la directiva</h3>
            <MovementVotes
              canVote={
                !locked &&
                canVoteOnMovement({
                  movement: detail,
                  userId: currentUserId,
                  mayApprove: can(access, PERMISSIONS.movements.approve),
                })
              }
              detail={detail}
            />
          </section>
        ) : null}

        <section className={movementDetailSheetMovementsPage.section}>
          <h3 className={movementDetailSheetMovementsPage.heading}>Comprobantes</h3>
          <MovementAttachments
            canAttach={canEdit && acceptsAttachments(detail)}
            canDownload={can(access, PERMISSIONS.vouchers.view)}
            detail={detail}
          />
        </section>

        <section className={movementDetailSheetMovementsPage.section}>
          <h3 className={movementDetailSheetMovementsPage.heading}>Historial de cambios</h3>
          <MovementRevisions revisions={describeRevisions(detail, names)} />
        </section>
      </div>
    </BoardFormSheet>
  );
}

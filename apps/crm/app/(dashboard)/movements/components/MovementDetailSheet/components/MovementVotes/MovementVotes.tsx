"use client";

import type { MovementDetailDto } from "@ancla/contracts";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardTextarea } from "@/components/dashboard/board/board-form";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { useTreasuryRequest } from "@/hooks/useTreasuryRequest";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { cn } from "@/lib/utils";

const DATE_TIME = "d MMM, HH:mm";

const movementVotesMovementsPage = {
  container: cn("flex flex-col gap-3"),
  summary: cn("text-[13.5px] text-[var(--tinta-suave)]"),
  list: cn("flex flex-col gap-2"),
  vote: cn(
    "flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-2xl bg-secondary px-3.5 py-2.5 text-[13px]",
  ),
  voter: cn("font-bold"),
  comment: cn("basis-full text-[var(--tinta-suave)]"),
  time: cn("ml-auto text-[12px] text-[var(--tinta-apagada)]"),
  form: cn("flex flex-col gap-3"),
  actions: cn("flex flex-wrap gap-2.5"),
  icon: cn("size-4"),
};

interface MovementVotesProps {
  detail: MovementDetailDto;
  /** Whether the signed-in user may vote on this entry now. */
  canVote: boolean;
}

const countOf = (detail: MovementDetailDto, decision: "approve" | "reject"): number =>
  detail.approvals.filter((approval) => approval.decision === decision).length;

/** The board's votes on a pending expense and, for who may, the vote itself. */
export function MovementVotes({ detail, canVote }: MovementVotesProps) {
  const { busy, run } = useTreasuryRequest();
  const [comment, setComment] = useState("");
  const approvals = countOf(detail, "approve");
  const rejections = countOf(detail, "reject");

  const vote = (decision: "approve" | "reject") =>
    run(
      () =>
        treasuryApiClient.treasury.movements[":id"].approvals.$post({
          param: { id: detail.id },
          json: { decision, comment: comment.trim() || null },
        }),
      decision === "approve" ? "Voto registrado: aprobado" : "Voto registrado: rechazado",
    );

  return (
    <div className={movementVotesMovementsPage.container} data-testid="movement-votes">
      <p className={movementVotesMovementsPage.summary}>
        {detail.status === "pending_approval"
          ? `Necesita ${detail.approvalQuorum} votos de la directiva para registrarse. Van ${approvals} a favor y ${rejections} en contra.`
          : `Se votó con un quórum de ${detail.approvalQuorum}: ${approvals} a favor y ${rejections} en contra.`}
      </p>
      {detail.approvals.length > 0 ? (
        <ul className={movementVotesMovementsPage.list}>
          {detail.approvals.map((approval) => (
            <li className={movementVotesMovementsPage.vote} key={approval.id}>
              <span className={movementVotesMovementsPage.voter}>
                {approval.userName ?? "Un miembro"}
              </span>
              <StatusPill tone={approval.decision === "approve" ? "green" : "rose"}>
                {approval.decision === "approve" ? "Aprobó" : "Rechazó"}
              </StatusPill>
              <span className={movementVotesMovementsPage.time}>
                {format(new Date(approval.createdAt), DATE_TIME, { locale: es })}
              </span>
              {approval.comment ? (
                <span className={movementVotesMovementsPage.comment}>{approval.comment}</span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {canVote ? (
        <div className={movementVotesMovementsPage.form}>
          <BoardTextarea
            hint="Opcional."
            id="movement-vote-comment"
            label="Comentario del voto"
            onChange={(event) => setComment(event.target.value)}
            value={comment}
          />
          <div className={movementVotesMovementsPage.actions}>
            <BoardButton disabled={busy} onClick={() => void vote("approve")} variant="primary">
              <Check aria-hidden="true" className={movementVotesMovementsPage.icon} />
              Aprobar
            </BoardButton>
            <BoardButton disabled={busy} onClick={() => void vote("reject")} variant="outline">
              <X aria-hidden="true" className={movementVotesMovementsPage.icon} />
              Rechazar
            </BoardButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}

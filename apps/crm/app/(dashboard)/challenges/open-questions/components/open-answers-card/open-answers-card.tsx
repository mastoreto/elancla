"use client";

import type { OpenAnswerDto } from "@ancla/contracts";
import { Hourglass, List } from "lucide-react";
import { useRouter } from "next/navigation";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { SegmentedToggle } from "@/components/dashboard/board/segmented-toggle";
import { cn } from "@/lib/utils";
import { useReviewOpenAnswer } from "../../hooks/useReviewOpenAnswer";
import {
  OPEN_ANSWER_TABLE_COLUMNS,
  OPEN_ANSWER_TABLE_HEADERS,
  OpenAnswerRow,
} from "../open-answer-row";

const openAnswersCardOpenQuestionsPage = {
  card: cn("flex flex-col gap-3 p-5"),
  header: cn("flex flex-wrap items-center justify-between gap-3"),
  title: cn("font-display text-lg font-medium"),
  description: cn("text-[13.5px] leading-normal text-[var(--tinta-suave)]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface OpenAnswersCardProps {
  answers: readonly OpenAnswerDto[];
  canEdit: boolean;
  /** Only the answers waiting for the pastoral (the AI could not grade them). */
  pendingOnly: boolean;
  /** The path of this page, to toggle the filter without losing the edition. */
  /** Where each filter leads; plain strings, since a server page cannot pass functions here. */
  filterHrefs: { all: string; pending: string };
}

/**
 * The written answers of the edition with the AI's grade and its feedback. The pastoral can change
 * any grade: the participant's points, the ranking and the progress follow.
 */
export function OpenAnswersCard({
  answers,
  canEdit,
  pendingOnly,
  filterHrefs,
}: OpenAnswersCardProps) {
  const router = useRouter();
  const control = useReviewOpenAnswer();
  return (
    <BoardCard className={openAnswersCardOpenQuestionsPage.card}>
      <div className={openAnswersCardOpenQuestionsPage.header}>
        <h2 className={openAnswersCardOpenQuestionsPage.title}>Respuestas escritas</h2>
        <SegmentedToggle
          label="Qué respuestas ver"
          onValueChange={(value) =>
            router.push(value === "pending" ? filterHrefs.pending : filterHrefs.all)
          }
          options={[
            { value: "all", label: "Todas", icon: List },
            { value: "pending", label: "Sin corregir", icon: Hourglass },
          ]}
          value={pendingOnly ? "pending" : "all"}
        />
      </div>
      <p className={openAnswersCardOpenQuestionsPage.description}>
        Las más nuevas primero. «Sin corregir» son las que la IA no pudo calificar: valen 0 hasta
        que las corrijas. Cambiar una nota sube o baja los puntos de la persona al instante.
      </p>
      {answers.length === 0 ? (
        <p className={openAnswersCardOpenQuestionsPage.empty} data-testid="open-answers-empty">
          Todavía no hay respuestas escritas.
        </p>
      ) : (
        <>
          <BoardTableHead columns={OPEN_ANSWER_TABLE_COLUMNS} labels={OPEN_ANSWER_TABLE_HEADERS} />
          <BoardTableList>
            {answers.map((answer) => (
              <OpenAnswerRow
                answer={answer}
                canEdit={canEdit}
                disabled={control.busy}
                key={answer.id}
                onReview={(verdict) => void control.review(answer.id, verdict)}
              />
            ))}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}

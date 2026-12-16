"use client";

import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardSwitchRow } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import { useOpenQuestionsSwitch } from "../../hooks/useOpenQuestionsSwitch";

const openQuestionsSwitchCardOpenQuestionsPage = {
  card: cn("flex flex-col gap-3 p-5"),
  title: cn("font-display text-lg font-medium"),
  description: cn("text-[13.5px] leading-normal text-[var(--tinta-suave)]"),
};

interface OpenQuestionsSwitchCardProps {
  enabled: boolean;
  canEdit: boolean;
}

/**
 * The switch that serves open questions. It stays off until the pastoral has approved questions
 * and trusts the grading; turning it off never touches the answers already given.
 */
export function OpenQuestionsSwitchCard({ enabled, canEdit }: OpenQuestionsSwitchCardProps) {
  const control = useOpenQuestionsSwitch(enabled);
  return (
    <BoardCard className={openQuestionsSwitchCardOpenQuestionsPage.card}>
      <h2 className={openQuestionsSwitchCardOpenQuestionsPage.title}>Preguntas abiertas</h2>
      <p className={openQuestionsSwitchCardOpenQuestionsPage.description}>
        Quien llega al nivel 3 puede encontrar, en lugar de su última pregunta de opción múltiple,
        una pregunta de respuesta escrita que vale 20 puntos. Una IA la compara con la respuesta de
        referencia que escribiste, con tres resultados: en la línea (20), parcial (10) o no va en la
        línea (0). Solo se sirven las preguntas aprobadas de cada día, y la respuesta de referencia
        nunca sale hacia la app ni hacia el sitio.
      </p>
      <BoardSwitchRow
        checked={control.enabled}
        disabled={!canEdit || control.busy}
        hint="Apagado, todos los cuestionarios son de opción múltiple."
        onCheckedChange={(next) => void control.setEnabled(next)}
        title="Servir preguntas abiertas a los participantes"
      />
    </BoardCard>
  );
}

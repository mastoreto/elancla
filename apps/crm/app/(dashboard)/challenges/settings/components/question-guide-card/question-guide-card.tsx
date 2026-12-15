"use client";

import { PERMISSIONS, QUESTION_GUIDE_MAX_LENGTH } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardTextarea } from "@/components/dashboard/board/board-form";
import { challengeQuestionsApiClient } from "@/lib/api/challengeQuestionsApiClient";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

const questionGuideCardChallengeSettingsPage = {
  card: cn("flex flex-col gap-3 p-5"),
  title: cn("font-display text-lg font-medium"),
  description: cn("text-[13.5px] leading-normal text-[var(--tinta-suave)]"),
  footer: cn("flex items-center justify-between gap-3"),
  count: cn("text-[12.5px] text-[var(--tinta-apagada)]"),
};

const PLACEHOLDER = [
  "Por ejemplo:",
  "- Preguntá por personajes, lugares y lo que hicieron, más que por fechas o números.",
  "- En el nivel 3, que la pregunta lleve a pensar cómo vivir lo que dice el pasaje.",
  "- Tono cercano, para jóvenes y adultos; nada de trampas en las opciones.",
  "- Una pregunta que me gusta: «¿Qué recibimos en Cristo según Efesios 1:3?»",
].join("\n");

interface QuestionGuideCardProps {
  guide: string;
}

/**
 * The church's own guide for the questions the AI writes: tone, kinds of questions, examples. It
 * is added to the fixed rules (only the texts of the day, one correct option) on every generation.
 */
export function QuestionGuideCard({ guide }: QuestionGuideCardProps) {
  const router = useRouter();
  const canEdit = can(useAccess(), PERMISSIONS.challenges.edit);
  const [text, setText] = useState(guide);
  const [isSaving, setIsSaving] = useState(false);

  async function save() {
    setIsSaving(true);
    try {
      const response = await challengeQuestionsApiClient.challenges.questions.guide.$put({
        json: { guide: text },
      });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      toast.success("Guía guardada: la próxima generación ya la usa");
      router.refresh();
    } catch {
      toast.error("No se pudo guardar la guía. Revisa tu conexión.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <BoardCard className={questionGuideCardChallengeSettingsPage.card}>
      <h2 className={questionGuideCardChallengeSettingsPage.title}>Guía para las preguntas</h2>
      <p className={questionGuideCardChallengeSettingsPage.description}>
        Cómo querés que la IA formule las preguntas: el tono, qué tipo de preguntas, qué evitar y
        ejemplos que te gusten. Se suma a las reglas fijas (usar solo el pasaje y el devocional del
        día, una sola opción correcta, citar el versículo) en cada generación. Las preguntas que ya
        existen no cambian.
      </p>
      <BoardTextarea
        disabled={!canEdit}
        id="challenge-question-guide"
        label="Guía"
        maxLength={QUESTION_GUIDE_MAX_LENGTH}
        onChange={(event) => setText(event.target.value)}
        placeholder={PLACEHOLDER}
        rows={10}
        value={text}
      />
      {canEdit ? (
        <div className={questionGuideCardChallengeSettingsPage.footer}>
          <span className={questionGuideCardChallengeSettingsPage.count}>
            {text.length} / {QUESTION_GUIDE_MAX_LENGTH}
          </span>
          <BoardButton disabled={isSaving} onClick={() => void save()} variant="primary">
            {isSaving ? "Guardando..." : "Guardar guía"}
          </BoardButton>
        </div>
      ) : null}
    </BoardCard>
  );
}

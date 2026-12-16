"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { challengeChurchesApiClient } from "@/lib/api/challengeChurchesApiClient";
import { cn } from "@/lib/utils";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

const NOT_FOUND = 404;

const addChallengeAdminCardChallengesPage = {
  card: cn("flex flex-col gap-3 p-5"),
  title: cn("font-display text-lg font-medium"),
  description: cn("text-[13.5px] leading-normal text-[var(--tinta-suave)]"),
  form: cn("flex flex-wrap items-end gap-3"),
  field: cn("min-w-60 flex-1"),
};

/**
 * Makes an existing account of the challenge a Challenge Admin: they see every church from the app
 * and can add more administrators there. The first one is added here.
 */
export function AddChallengeAdminCard() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    try {
      const response = await challengeChurchesApiClient.challenges.churches.admins.$post({
        json: { email },
      });
      if (response.status === NOT_FOUND) {
        toast.error(
          "No hay una cuenta del Desafío con ese correo. Tiene que registrarse en la app.",
        );
        return;
      }
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      toast.success("Listo: ya ve «Administrar» en Configuración.");
      setEmail("");
    } catch {
      toast.error("No se pudo sumar. Revisa tu conexión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <BoardCard className={addChallengeAdminCardChallengesPage.card}>
      <h2 className={addChallengeAdminCardChallengesPage.title}>Administrador del Desafío</h2>
      <p className={addChallengeAdminCardChallengesPage.description}>
        Quien administra el Desafío ve todas las iglesias desde la app (ranking detallado,
        penalizaciones y mensaje de juego limpio) y puede sumar a otros. Escribe el correo de una
        cuenta del Desafío ya registrada.
      </p>
      <div className={addChallengeAdminCardChallengesPage.form}>
        <div className={addChallengeAdminCardChallengesPage.field}>
          <BoardInput
            id="challenge-admin-email"
            label="Correo de la cuenta"
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            value={email}
          />
        </div>
        <BoardButton
          disabled={busy || email.trim() === ""}
          onClick={() => void add()}
          variant="primary"
        >
          Sumar administrador
        </BoardButton>
      </div>
    </BoardCard>
  );
}

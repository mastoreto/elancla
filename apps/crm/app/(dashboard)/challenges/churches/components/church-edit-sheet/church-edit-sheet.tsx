"use client";

import type { CrmChurchDto } from "@ancla/contracts";
import { FAIR_PLAY_MESSAGE_MAX_LENGTH } from "@ancla/contracts";
import { KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { BoardInput, BoardSwitchRow, BoardTextarea } from "@/components/dashboard/board/board-form";
import { BoardFormSheet } from "@/components/dashboard/board/board-form-sheet";
import { challengeChurchesApiClient } from "@/lib/api/challengeChurchesApiClient";
import { cn } from "@/lib/utils";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

const FALLBACK_MESSAGE = "No se pudo guardar. Revisa tu conexión.";
const LANGUAGES = [
  { locale: "es", label: "Mensaje en español" },
  { locale: "en", label: "Mensaje en inglés" },
  { locale: "pt", label: "Mensaje en portugués" },
] as const;

const churchEditSheetChallengesPage = {
  form: cn("flex flex-col gap-4"),
  footer: cn("flex flex-wrap items-center justify-between gap-2.5"),
  codeRow: cn("flex items-center justify-between gap-3"),
  code: cn("font-mono text-lg font-bold tracking-wider"),
  icon: cn("size-4"),
};

interface ChurchEditSheetProps {
  church: CrmChurchDto;
  onClose: () => void;
}

/** Edits a church: its name, whether it is hidden, its fair-play notice, and its code. */
export function ChurchEditSheet({ church, onClose }: ChurchEditSheetProps) {
  const router = useRouter();
  const [name, setName] = useState(church.name);
  const [hidden, setHidden] = useState(church.status === "hidden");
  const [fairPlayEnabled, setFairPlayEnabled] = useState(church.fairPlay.enabled);
  const [messages, setMessages] = useState<Record<string, string>>({ ...church.fairPlay.messages });
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const response = await challengeChurchesApiClient.challenges.churches[":id"].$patch({
        param: { id: church.id },
        json: {
          name: name.trim(),
          status: hidden ? "hidden" : "active",
          fairPlay: { enabled: fairPlayEnabled, messages },
        },
      });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      toast.success("Iglesia guardada.");
      router.refresh();
      onClose();
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  async function regenerate() {
    setBusy(true);
    try {
      const response = await challengeChurchesApiClient.challenges.churches[":id"][
        "regenerate-code"
      ].$post({ param: { id: church.id } });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      toast.success("Generamos un código nuevo. El anterior ya no sirve.");
      router.refresh();
      onClose();
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return (
    <BoardFormSheet
      description="El mensaje de juego limpio se muestra antes de cada cuestionario; si lo apagas, las reglas de tiempo y salidas siguen aplicando."
      onClose={onClose}
      open={true}
      title={church.name}
    >
      <div className={churchEditSheetChallengesPage.form}>
        <BoardInput
          id="church-name"
          label="Nombre"
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
        {church.isHost ? null : (
          <BoardSwitchRow
            checked={hidden}
            hint="Una iglesia oculta no admite nuevas personas; quienes ya estaban siguen en ella."
            onCheckedChange={setHidden}
            title="Ocultar iglesia"
          />
        )}
        <BoardSwitchRow
          checked={fairPlayEnabled}
          hint="Apagado: el cuestionario empieza directo."
          onCheckedChange={setFairPlayEnabled}
          title="Mostrar el mensaje de juego limpio"
        />
        {LANGUAGES.map(({ locale, label }) => (
          <BoardTextarea
            hint="Vacío: se usa el mensaje por defecto."
            id={`church-fair-play-${locale}`}
            key={locale}
            label={label}
            maxLength={FAIR_PLAY_MESSAGE_MAX_LENGTH}
            onChange={(event) => setMessages({ ...messages, [locale]: event.target.value })}
            rows={4}
            value={messages[locale] ?? ""}
          />
        ))}
        <div className={churchEditSheetChallengesPage.codeRow}>
          <span className={churchEditSheetChallengesPage.code}>{church.code}</span>
          <BoardConfirmDialog
            confirmIcon={
              <KeyRound aria-hidden="true" className={churchEditSheetChallengesPage.icon} />
            }
            confirmLabel="Regenerar código"
            description="El código anterior deja de funcionar: quienes ya están dentro siguen en la iglesia, pero los enlaces de invitación viejos no sirven."
            icon={<KeyRound aria-hidden="true" className="size-6" />}
            onConfirm={() => void regenerate()}
            title="¿Regenerar el código?"
            trigger={
              <BoardButton disabled={busy} variant="outline">
                Regenerar código
              </BoardButton>
            }
          />
        </div>
        <div className={churchEditSheetChallengesPage.footer}>
          <BoardButton disabled={busy} onClick={onClose} variant="outline">
            Cancelar
          </BoardButton>
          <BoardButton
            data-testid="challenge-church-save"
            disabled={busy}
            onClick={() => void save()}
            variant="primary"
          >
            {busy ? "Guardando..." : "Guardar"}
          </BoardButton>
        </div>
      </div>
    </BoardFormSheet>
  );
}

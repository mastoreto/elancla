"use client";

import { ANNOUNCEMENT_TITLE_MAX_LENGTH } from "@ancla/contracts";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  BoardFormCard,
  BoardFormFooter,
  BoardFormSection,
  BoardFormSections,
  BoardInput,
} from "@/components/dashboard/board/board-form";
import { getChurchRoutePath } from "@/lib/church";
import { useCreateAnnouncement } from "../../hooks/useCreateAnnouncement";

/** Only the title: the editor then completes the text, the period, the image and the button. */
export function NewAnnouncementForm() {
  const [title, setTitle] = useState("");
  const { busy, create } = useCreateAnnouncement();
  const trimmed = title.trim();

  return (
    <BoardFormCard
      subtitle="Empieza con el título en el idioma principal. En el editor sigues con el texto, las fechas, la imagen y el botón."
      title="Nuevo aviso"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (trimmed) void create({ title: trimmed });
        }}
      >
        <BoardFormSections>
          <BoardFormSection>
            <BoardInput
              autoFocus={true}
              data-testid="announcement-new-title"
              id="announcement-new-title"
              label="Título"
              maxLength={ANNOUNCEMENT_TITLE_MAX_LENGTH}
              onChange={(event) => setTitle(event.target.value)}
              value={title}
            />
          </BoardFormSection>
        </BoardFormSections>
        <BoardFormFooter>
          <BoardButton href={getChurchRoutePath("announcements")} variant="ghost">
            Cancelar
          </BoardButton>
          <BoardButton
            data-testid="announcement-create"
            disabled={!trimmed || busy}
            onClick={() => void create({ title: trimmed })}
            variant="primary"
          >
            {busy ? "Creando…" : "Crear aviso"}
          </BoardButton>
        </BoardFormFooter>
      </form>
    </BoardFormCard>
  );
}

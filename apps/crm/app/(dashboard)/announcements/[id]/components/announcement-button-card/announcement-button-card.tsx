"use client";

import { ANNOUNCEMENT_LINK_URL_MAX_LENGTH, type AnnouncementTheme } from "@ancla/contracts";
import { MinistryImageField } from "@/app/(dashboard)/ministries/components/ministry-image-field";
import {
  BoardFormCard,
  BoardFormDivider,
  BoardFormSection,
  BoardFormSections,
  BoardInput,
  BoardSelect,
} from "@/components/dashboard/board/board-form";
import type { AnnouncementFormErrors, AnnouncementFormValues } from "../../types";

/** One option per theme the web knows how to draw (`ANNOUNCEMENT_THEMES`). */
const THEME_OPTIONS = [
  { value: "classic", label: "Clásico (colores de la iglesia)" },
  { value: "christmas", label: "Navidad (diseño de /navidad)" },
  { value: "challenge", label: "Desafío de verano (diseño de desafio.elancla.uy)" },
] as const satisfies readonly { value: AnnouncementTheme; label: string }[];

interface AnnouncementButtonCardProps {
  values: AnnouncementFormValues;
  errors: Pick<AnnouncementFormErrors, "general">;
  disabled: boolean;
  onChange: (patch: Partial<AnnouncementFormValues>) => void;
}

/** What does not change with the language: the look, the image and the link of the button. */
export function AnnouncementButtonCard({
  values,
  errors,
  disabled,
  onChange,
}: AnnouncementButtonCardProps) {
  return (
    <BoardFormCard
      subtitle="El estilo viste el aviso con el diseño de un evento. La imagen es opcional. El botón aparece solo si hay enlace y su etiqueta en cada idioma."
      title="Estilo, imagen y botón"
    >
      <BoardFormSections>
        <BoardFormSection>
          <BoardSelect
            disabled={disabled}
            hint="Los estilos de evento usan su propia ilustración: la imagen no se muestra."
            id="announcement-theme"
            label="Estilo del aviso"
            onValueChange={(theme) => onChange({ theme: theme as AnnouncementTheme })}
            options={THEME_OPTIONS}
            value={values.theme}
          />
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <MinistryImageField
            disabled={disabled}
            error={errors.general.image}
            hint="JPG, PNG, WebP o AVIF"
            id="announcement-image"
            label="Imagen del aviso (opcional)"
            mediaId={values.imageMediaId}
            onChange={(imageMediaId) => onChange({ imageMediaId })}
            title="Arrastra la imagen"
          />
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <BoardInput
            data-testid="announcement-link-url"
            disabled={disabled}
            error={errors.general.linkUrl}
            hint="Una ruta del sitio (/calendario-anual) o una URL https. Vacío: sin botón."
            id="announcement-link-url"
            label="Enlace del botón (opcional)"
            maxLength={ANNOUNCEMENT_LINK_URL_MAX_LENGTH}
            onChange={(event) => onChange({ linkUrl: event.target.value })}
            value={values.linkUrl}
          />
        </BoardFormSection>
      </BoardFormSections>
    </BoardFormCard>
  );
}

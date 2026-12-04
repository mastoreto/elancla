"use client";

import { ANNOUNCEMENT_LINK_URL_MAX_LENGTH } from "@ancla/contracts";
import { MinistryImageField } from "@/app/(dashboard)/ministries/components/ministry-image-field";
import {
  BoardFormCard,
  BoardFormDivider,
  BoardFormSection,
  BoardFormSections,
  BoardInput,
} from "@/components/dashboard/board/board-form";
import type { AnnouncementFormErrors, AnnouncementFormValues } from "../../types";

interface AnnouncementButtonCardProps {
  values: AnnouncementFormValues;
  errors: Pick<AnnouncementFormErrors, "general">;
  disabled: boolean;
  onChange: (patch: Partial<AnnouncementFormValues>) => void;
}

/** What does not change with the language: the image and the link of the button. */
export function AnnouncementButtonCard({
  values,
  errors,
  disabled,
  onChange,
}: AnnouncementButtonCardProps) {
  return (
    <BoardFormCard
      subtitle="La imagen es opcional. El botón aparece solo si hay enlace y su etiqueta en cada idioma."
      title="Imagen y botón"
    >
      <BoardFormSections>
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

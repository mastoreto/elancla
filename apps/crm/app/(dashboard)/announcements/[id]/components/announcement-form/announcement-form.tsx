"use client";

import { type EditorialStatusDto, PERMISSIONS } from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { LocaleTabs } from "@/components/content/locale-tabs";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  BoardFormCard,
  BoardFormFooter,
  BoardFormSections,
} from "@/components/dashboard/board/board-form";
import { EditorialStatusBar } from "@/components/editorial/editorial-status-bar";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import type { AnnouncementSite } from "../../../types";
import { useAnnouncementFormState } from "../../hooks/useAnnouncementFormState";
import { useSaveAnnouncementDraft } from "../../hooks/useSaveAnnouncementDraft";
import {
  incompleteAnnouncementLocales,
  toAnnouncementSnapshot,
} from "../../utils/announcementFormValues";
import {
  hasAnnouncementFormErrors,
  validateAnnouncementForm,
} from "../../utils/validateAnnouncementForm";
import { AnnouncementButtonCard } from "../announcement-button-card";
import { AnnouncementPeriodCard } from "../announcement-period-card";
import { AnnouncementPreview } from "../announcement-preview";
import { AnnouncementTranslationFields } from "../announcement-translation-fields";
import { DeleteAnnouncementButton } from "../delete-announcement-button";

const announcementFormAnnouncementsPage = {
  container: cn("flex flex-col gap-[18px]"),
};

interface AnnouncementFormProps {
  announcementId: string;
  status: EditorialStatusDto;
  site: AnnouncementSite;
}

/** The editor of an announcement: status bar, text by language, period, image, button and preview. */
export function AnnouncementForm({ announcementId, status, site }: AnnouncementFormProps) {
  const { locales, defaultLocale, timezone } = site;
  const access = useAccess();
  const canEdit = can(access, PERMISSIONS.announcements.edit);
  const { values, updateDetails, updateTranslation } = useAnnouncementFormState(status, site);
  const [activeLocale, setActiveLocale] = useState(defaultLocale);
  const [showErrors, setShowErrors] = useState(false);
  const { busy, save } = useSaveAnnouncementDraft(announcementId);

  const errors = validateAnnouncementForm(values, defaultLocale, timezone);
  const snapshot = () => toAnnouncementSnapshot(values, defaultLocale, timezone);
  const activeValues = values.translations[activeLocale];

  async function submit(): Promise<void> {
    if (!hasAnnouncementFormErrors(errors)) {
      await save(snapshot());
      return;
    }
    setShowErrors(true);
    toast.error("Revisa los campos marcados.");
    const firstWithErrors = locales.find((locale) => errors.translations[locale]);
    if (firstWithErrors) setActiveLocale(firstWithErrors);
  }

  return (
    <div className={announcementFormAnnouncementsPage.container}>
      <EditorialStatusBar
        contentType="announcement"
        entityId={announcementId}
        getSnapshot={snapshot}
        showSaveDraft={false}
        status={status}
      />
      <BoardFormCard
        subtitle="El título, el texto y la etiqueta del botón en cada idioma."
        title="Contenido del aviso"
      >
        <BoardFormSections>
          <LocaleTabs
            defaultLocale={defaultLocale}
            incompleteLocales={incompleteAnnouncementLocales(values, locales)}
            label="Idioma del aviso"
            locales={locales}
            onChange={setActiveLocale}
            value={activeLocale}
          />
          {activeValues ? (
            <AnnouncementTranslationFields
              disabled={!canEdit}
              errors={showErrors ? (errors.translations[activeLocale] ?? {}) : {}}
              key={activeLocale}
              locale={activeLocale}
              onChange={(patch) => updateTranslation(activeLocale, patch)}
              values={activeValues}
            />
          ) : null}
        </BoardFormSections>
      </BoardFormCard>
      <AnnouncementPeriodCard
        disabled={!canEdit}
        errors={showErrors ? errors : { general: {} }}
        onChange={updateDetails}
        timezone={timezone}
        values={values}
      />
      <AnnouncementButtonCard
        disabled={!canEdit}
        errors={showErrors ? errors : { general: {} }}
        onChange={updateDetails}
        values={values}
      />
      {activeValues ? (
        <AnnouncementPreview
          hasImage={values.imageMediaId !== ""}
          hasLink={values.linkUrl.trim() !== ""}
          values={activeValues}
        />
      ) : null}
      <BoardFormFooter>
        <BoardButton href={getChurchRoutePath("announcements")} variant="ghost">
          Volver
        </BoardButton>
        {can(access, PERMISSIONS.announcements.delete) && !status.live ? (
          <DeleteAnnouncementButton announcementId={announcementId} />
        ) : null}
        {canEdit ? (
          <BoardButton
            data-testid="announcement-save-draft"
            disabled={busy}
            onClick={() => void submit()}
            variant="primary"
          >
            {busy ? "Guardando…" : "Guardar borrador"}
          </BoardButton>
        ) : null}
      </BoardFormFooter>
    </div>
  );
}

"use client";

import { type EditorialStatusDto, PERMISSIONS, type PlatformLinkDto } from "@ancla/contracts";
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
import type { SermonSeriesOption } from "../../../types";
import { useSaveSermonDraft } from "../../hooks/useSaveSermonDraft";
import { useSermonFormState } from "../../hooks/useSermonFormState";
import type { SermonFormOptions, SiteLocales } from "../../types";
import { publishedLocalesOf } from "../../utils/publishedLocales";
import { toSermonSnapshot } from "../../utils/sermonFormValues";
import { hasSermonFormErrors, validateSermonForm } from "../../utils/validateSermonForm";
import { DeleteSermonButton } from "../delete-sermon-button";
import { SermonDetailsCard } from "../sermon-details-card";
import { SermonPlatformCard } from "../sermon-platform-card";
import { SermonTranslationFields } from "../sermon-translation-fields";

const sermonFormSermonsPage = {
  container: cn("flex flex-col gap-[18px]"),
};

interface SermonFormProps {
  sermonId: string;
  status: EditorialStatusDto;
  site: SiteLocales;
  options: SermonFormOptions;
  platform: PlatformLinkDto | null;
}

export function SermonForm({ sermonId, status, site, options, platform }: SermonFormProps) {
  const { locales, defaultLocale } = site;
  const access = useAccess();
  const canEdit = can(access, PERMISSIONS.sermons.edit);
  const { values, updateDetails, updateTranslation, updateTitle } = useSermonFormState(
    status,
    locales,
  );
  const [series, setSeries] = useState<readonly SermonSeriesOption[]>(options.series);
  const [activeLocale, setActiveLocale] = useState(defaultLocale);
  const [showErrors, setShowErrors] = useState(false);
  const { busy, save } = useSaveSermonDraft(sermonId);

  const errors = validateSermonForm(values, defaultLocale);
  const snapshot = () => toSermonSnapshot(values, defaultLocale);
  const sent = Object.keys(snapshot().translations as Record<string, unknown>);
  const activeValues = values.translations[activeLocale];

  async function submit(): Promise<void> {
    if (!hasSermonFormErrors(errors)) {
      await save(snapshot());
      return;
    }
    setShowErrors(true);
    toast.error("Revisa los campos marcados.");
    const firstWithErrors = locales.find((locale) => errors.translations[locale]);
    if (firstWithErrors) setActiveLocale(firstWithErrors);
  }

  return (
    <div className={sermonFormSermonsPage.container}>
      <EditorialStatusBar
        contentType="sermon"
        entityId={sermonId}
        getSnapshot={snapshot}
        showSaveDraft={false}
        status={status}
      />
      <BoardFormCard
        subtitle="El título, la dirección, el contenido y el SEO del sermón en cada idioma."
        title="Contenido del sermón"
      >
        <BoardFormSections>
          <LocaleTabs
            defaultLocale={defaultLocale}
            incompleteLocales={locales.filter((locale) => !sent.includes(locale))}
            label="Idioma del sermón"
            locales={locales}
            onChange={setActiveLocale}
            value={activeLocale}
          />
          {activeValues ? (
            <SermonTranslationFields
              disabled={!canEdit}
              errors={showErrors ? (errors.translations[activeLocale] ?? {}) : {}}
              key={activeLocale}
              locale={activeLocale}
              onChange={(patch) => updateTranslation(activeLocale, patch)}
              onTitleChange={(title) => updateTitle(activeLocale, title)}
              slugLocked={publishedLocalesOf(status).includes(activeLocale)}
              values={activeValues}
            />
          ) : null}
        </BoardFormSections>
      </BoardFormCard>
      <SermonDetailsCard
        defaultLocale={defaultLocale}
        disabled={!canEdit}
        errors={showErrors ? errors : { general: {}, passages: {} }}
        onChange={updateDetails}
        onSeriesCreated={(created) => setSeries((previous) => [...previous, created])}
        preachers={options.preachers}
        series={series}
        values={values}
      />
      <SermonPlatformCard canRefresh={canEdit} platform={platform} sermonId={sermonId} />
      <BoardFormFooter>
        <BoardButton href={getChurchRoutePath("sermons")} variant="ghost">
          Volver
        </BoardButton>
        {can(access, PERMISSIONS.sermons.delete) && !status.live ? (
          <DeleteSermonButton sermonId={sermonId} />
        ) : null}
        {canEdit ? (
          <BoardButton
            data-testid="sermon-save-draft"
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

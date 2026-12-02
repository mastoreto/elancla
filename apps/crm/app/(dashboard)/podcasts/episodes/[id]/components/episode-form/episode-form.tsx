"use client";

import {
  type EditorialStatusDto,
  PERMISSIONS,
  type PodcastEpisodeListItemDto,
} from "@ancla/contracts";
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
import type { SiteLocales } from "../../../../types";
import { useEpisodeFormState } from "../../hooks/useEpisodeFormState";
import { useSaveEpisodeDraft } from "../../hooks/useSaveEpisodeDraft";
import { incompleteEpisodeLocales, toEpisodeSnapshot } from "../../utils/episodeFormValues";
import { hasEpisodeFormErrors, validateEpisodeForm } from "../../utils/validateEpisodeForm";
import { DeleteEpisodeButton } from "../delete-episode-button";
import { EpisodeDetailsCard } from "../episode-details-card";
import { EpisodeLinksCard } from "../episode-links-card";
import { EpisodeTranslationFields } from "../episode-translation-fields";

const episodeFormPodcastsPage = {
  container: cn("flex flex-col gap-[18px]"),
};

interface EpisodeFormProps {
  episode: PodcastEpisodeListItemDto;
  status: EditorialStatusDto;
  site: SiteLocales;
}

/** The editor of an episode: status bar, text by language, details, links by platform and actions. */
export function EpisodeForm({ episode, status, site }: EpisodeFormProps) {
  const { locales, defaultLocale } = site;
  const access = useAccess();
  const canEdit = can(access, PERMISSIONS.podcasts.edit);
  const { values, updateDetails, updateTranslation } = useEpisodeFormState(status, locales);
  const [activeLocale, setActiveLocale] = useState(defaultLocale);
  const [showErrors, setShowErrors] = useState(false);
  const { busy, save } = useSaveEpisodeDraft(episode.id);

  const errors = validateEpisodeForm(values, defaultLocale);
  const snapshot = () => toEpisodeSnapshot(values, defaultLocale);
  const activeValues = values.translations[activeLocale];

  async function submit(): Promise<void> {
    if (!hasEpisodeFormErrors(errors)) {
      await save(snapshot());
      return;
    }
    setShowErrors(true);
    toast.error("Revisa los campos marcados.");
    const firstWithErrors = locales.find((locale) => errors.translations[locale]);
    if (firstWithErrors) setActiveLocale(firstWithErrors);
  }

  return (
    <div className={episodeFormPodcastsPage.container}>
      <EditorialStatusBar
        contentType="podcast-episode"
        entityId={episode.id}
        getSnapshot={snapshot}
        showSaveDraft={false}
        status={status}
      />
      <BoardFormCard
        subtitle="El título y la descripción del episodio en cada idioma."
        title="Contenido del episodio"
      >
        <BoardFormSections>
          <LocaleTabs
            defaultLocale={defaultLocale}
            incompleteLocales={incompleteEpisodeLocales(values, locales)}
            label="Idioma del episodio"
            locales={locales}
            onChange={setActiveLocale}
            value={activeLocale}
          />
          {activeValues ? (
            <EpisodeTranslationFields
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
      <EpisodeDetailsCard
        disabled={!canEdit}
        errors={showErrors ? errors : { general: {} }}
        onChange={updateDetails}
        showName={episode.show.name}
        values={values}
      />
      <EpisodeLinksCard canEdit={canEdit} episodeId={episode.id} links={episode.links} />
      <BoardFormFooter>
        <BoardButton href={getChurchRoutePath("podcasts")} variant="ghost">
          Volver
        </BoardButton>
        {can(access, PERMISSIONS.podcasts.delete) && !status.live ? (
          <DeleteEpisodeButton episodeId={episode.id} />
        ) : null}
        {canEdit ? (
          <BoardButton
            data-testid="episode-save-draft"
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

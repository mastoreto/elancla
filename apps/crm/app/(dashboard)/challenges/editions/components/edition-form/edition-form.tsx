"use client";

import {
  CHALLENGE_DESCRIPTION_MAX_LENGTH,
  CHALLENGE_SEO_DESCRIPTION_MAX_LENGTH,
  CHALLENGE_SUBTITLE_MAX_LENGTH,
  CHALLENGE_TITLE_MAX_LENGTH,
  type ChallengeEditionDto,
  PERMISSIONS,
} from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { LocaleTabs } from "@/components/content/locale-tabs";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import {
  BoardFormCard,
  BoardFormFooter,
  BoardFormRow,
  BoardFormSections,
  BoardInput,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { CoverField } from "../../../components/cover-field";
import type { ChallengeSite } from "../../../types";
import { useDeleteEdition } from "../../hooks/useDeleteEdition";
import { useSaveEdition } from "../../hooks/useSaveEdition";
import type { EditionFormValues, EditionTranslationValues } from "../../types";
import {
  EMPTY_TRANSLATION,
  toEditionBody,
  toEditionFormValues,
  validateEditionForm,
} from "../../utils/editionFormValues";
import { ReadingsEditor } from "../readings-editor";

const editionFormChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
};

interface EditionFormProps {
  edition: ChallengeEditionDto | null;
  site: ChallengeSite;
}

/** Creates or edits an edition: year, dates, texts by language, readings and cover. */
export function EditionForm({ edition, site }: EditionFormProps) {
  const access = useAccess();
  const canEdit = can(
    access,
    edition ? PERMISSIONS.challenges.edit : PERMISSIONS.challenges.create,
  );
  const [values, setValues] = useState<EditionFormValues>(() =>
    toEditionFormValues(edition, site.locales),
  );
  const [activeLocale, setActiveLocale] = useState(site.defaultLocale);
  const [showErrors, setShowErrors] = useState(false);
  const { busy, save } = useSaveEdition();
  const deletion = useDeleteEdition();
  const errors = validateEditionForm(values, site.defaultLocale);
  const shown = showErrors ? errors : {};
  const translation = values.translations[activeLocale] ?? EMPTY_TRANSLATION;

  const update = (patch: Partial<EditionFormValues>) =>
    setValues((previous) => ({ ...previous, ...patch }));
  const updateTranslation = (patch: Partial<EditionTranslationValues>) =>
    setValues((previous) => ({
      ...previous,
      translations: {
        ...previous.translations,
        [activeLocale]: { ...(previous.translations[activeLocale] ?? EMPTY_TRANSLATION), ...patch },
      },
    }));

  async function submit(): Promise<void> {
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      toast.error("Revisa los campos marcados.");
      return;
    }
    await save(
      toEditionBody(values),
      edition ? { id: edition.id, version: edition.version } : undefined,
    );
  }

  return (
    <div className={editionFormChallengesPage.container}>
      <BoardFormCard subtitle="El año, las fechas y la portada de la edición." title="Edición">
        <BoardFormSections>
          <BoardFormRow columns={3}>
            <BoardInput
              disabled={!canEdit}
              error={shown.year}
              id="challenge-edition-year"
              inputMode="numeric"
              label="Año"
              onChange={(event) => update({ year: event.target.value })}
              type="number"
              value={values.year}
            />
            <BoardInput
              disabled={!canEdit}
              error={shown.startsOn}
              id="challenge-edition-starts"
              label="Empieza"
              onChange={(event) => update({ startsOn: event.target.value })}
              type="date"
              value={values.startsOn}
            />
            <BoardInput
              disabled={!canEdit}
              error={shown.endsOn}
              id="challenge-edition-ends"
              label="Termina"
              onChange={(event) => update({ endsOn: event.target.value })}
              type="date"
              value={values.endsOn}
            />
          </BoardFormRow>
          <CoverField
            id="challenge-edition-cover"
            coverAlt={values.coverAlt}
            coverName={values.coverName}
            disabled={!canEdit}
            onChange={update}
          />
        </BoardFormSections>
      </BoardFormCard>
      <BoardFormCard
        subtitle="Lo que el sitio muestra en cada idioma; los que faltan usan el principal."
        title="Textos"
      >
        <BoardFormSections>
          <LocaleTabs
            defaultLocale={site.defaultLocale}
            incompleteLocales={site.locales.filter(
              (locale) => (values.translations[locale]?.title ?? "").trim() === "",
            )}
            label="Idioma de la edición"
            locales={site.locales}
            onChange={setActiveLocale}
            value={activeLocale}
          />
          <BoardInput
            disabled={!canEdit}
            error={activeLocale === site.defaultLocale ? shown.title : undefined}
            id={`challenge-edition-title-${activeLocale}`}
            label="Título"
            maxLength={CHALLENGE_TITLE_MAX_LENGTH}
            onChange={(event) => updateTranslation({ title: event.target.value })}
            placeholder="Efesios"
            value={translation.title}
          />
          <BoardInput
            disabled={!canEdit}
            id={`challenge-edition-subtitle-${activeLocale}`}
            label="Subtítulo (opcional)"
            maxLength={CHALLENGE_SUBTITLE_MAX_LENGTH}
            onChange={(event) => updateTranslation({ subtitle: event.target.value })}
            placeholder="Capítulos 1 al 6"
            value={translation.subtitle}
          />
          <BoardTextarea
            disabled={!canEdit}
            id={`challenge-edition-description-${activeLocale}`}
            label="Descripción (opcional)"
            maxLength={CHALLENGE_DESCRIPTION_MAX_LENGTH}
            onChange={(event) => updateTranslation({ description: event.target.value })}
            value={translation.description}
          />
          <BoardInput
            disabled={!canEdit}
            hint="Para buscadores y al compartir; si falta se usa la descripción."
            id={`challenge-edition-seo-${activeLocale}`}
            label="Descripción para buscadores (opcional)"
            maxLength={CHALLENGE_SEO_DESCRIPTION_MAX_LENGTH}
            onChange={(event) => updateTranslation({ seoDescription: event.target.value })}
            value={translation.seoDescription}
          />
        </BoardFormSections>
      </BoardFormCard>
      <BoardFormCard
        subtitle="El libro o los capítulos de cada tramo y los días que abarca."
        title="Lecturas"
      >
        <ReadingsEditor
          disabled={!canEdit}
          error={shown.readings}
          onChange={(readings) => update({ readings })}
          readings={values.readings}
          showErrors={showErrors}
        />
      </BoardFormCard>
      <BoardFormFooter>
        <BoardButton href={getChurchRoutePath("challenges")} variant="ghost">
          Volver
        </BoardButton>
        {edition && edition.devotionalCount === 0 && can(access, PERMISSIONS.challenges.delete) ? (
          <BoardConfirmDialog
            description="La edición se borra para siempre. Solo se puede borrar una edición sin devocionales."
            onConfirm={() => void deletion.remove(edition.id)}
            title="Eliminar la edición"
            trigger={
              <BoardButton disabled={deletion.busy} variant="outline">
                Eliminar
              </BoardButton>
            }
          />
        ) : null}
        {canEdit ? (
          <BoardButton
            data-testid="challenge-edition-save"
            disabled={busy}
            onClick={() => void submit()}
            variant="primary"
          >
            {busy ? "Guardando…" : "Guardar edición"}
          </BoardButton>
        ) : null}
      </BoardFormFooter>
    </div>
  );
}

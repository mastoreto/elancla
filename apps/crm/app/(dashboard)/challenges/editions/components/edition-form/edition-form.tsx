"use client";

import {
  CHALLENGE_BADGE_NAME_MAX_LENGTH,
  CHALLENGE_DESCRIPTION_MAX_LENGTH,
  CHALLENGE_REMINDER_HOUR_MAX,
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
  BoardSelect,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { BoardTabs } from "@/components/dashboard/board/board-tabs";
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
  EDITION_FORM_TABS,
  type EditionFormTab,
  invalidEditionTabs,
} from "../../utils/editionFormTab";
import {
  EMPTY_TRANSLATION,
  toEditionBody,
  toEditionFormValues,
  validateEditionForm,
} from "../../utils/editionFormValues";
import { BadgeField } from "../badge-field";
import { ReadingsEditor } from "../readings-editor";

const editionFormChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
};

const REMINDER_HOUR_OPTIONS = Array.from(
  { length: CHALLENGE_REMINDER_HOUR_MAX + 1 },
  (_, hour) => ({
    value: String(hour),
    label: `${String(hour).padStart(2, "0")}:00`,
  }),
);

interface EditionFormProps {
  edition: ChallengeEditionDto | null;
  site: ChallengeSite;
  /** Inside the challenge's Configuración tab: no way back, and saving stays on the tab. */
  embedded?: boolean;
}

/** Creates or edits an edition: year, dates, texts by language, readings, cover and badge. */
export function EditionForm({ edition, site, embedded = false }: EditionFormProps) {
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
  const [tab, setTab] = useState<EditionFormTab>("general");
  const { busy, save } = useSaveEdition(embedded ? "configuracion" : "lecturas");
  const deletion = useDeleteEdition();
  const errors = validateEditionForm(values, site.defaultLocale);
  const shown = showErrors ? errors : {};
  const translation = values.translations[activeLocale] ?? EMPTY_TRANSLATION;
  const invalidTabs = invalidEditionTabs(shown);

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
      // The first field to fix may sit on a tab that is not open.
      setTab(invalidEditionTabs(errors)[0] ?? tab);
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
      <BoardTabs
        items={EDITION_FORM_TABS.map((item) => ({
          ...item,
          invalid: invalidTabs.includes(item.value),
        }))}
        label="Partes de la edición"
        onValueChange={setTab}
        value={tab}
      />
      {tab === "general" ? (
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
      ) : null}
      {tab === "textos" ? (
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
            <BoardInput
              disabled={!canEdit}
              hint="Se muestra junto a la imagen de la insignia."
              id={`challenge-edition-badge-name-${activeLocale}`}
              label="Nombre de la insignia (opcional)"
              maxLength={CHALLENGE_BADGE_NAME_MAX_LENGTH}
              onChange={(event) => updateTranslation({ badgeName: event.target.value })}
              placeholder="Desafío de Verano 2027 · Génesis"
              value={translation.badgeName}
            />
          </BoardFormSections>
        </BoardFormCard>
      ) : null}
      {tab === "plan" ? (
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
      ) : null}
      {tab === "insignia" ? (
        <BoardFormCard
          subtitle="Lo que gana quien completa el desafío y la hora del recordatorio diario."
          title="Insignia y recordatorio"
        >
          <BoardFormSections>
            <BadgeField disabled={!canEdit} fileName={values.badgeFileName} onChange={update} />
            <BoardSelect
              disabled={!canEdit}
              hint="La hora que se propone al activar el recordatorio; cada persona puede cambiarla."
              id="challenge-edition-reminder-hour"
              label="Hora sugerida del recordatorio"
              onValueChange={(hour) => update({ reminderDefaultHour: Number(hour) })}
              options={REMINDER_HOUR_OPTIONS}
              value={String(values.reminderDefaultHour)}
            />
          </BoardFormSections>
        </BoardFormCard>
      ) : null}
      <BoardFormFooter>
        {embedded ? null : (
          <BoardButton href={getChurchRoutePath("challenges")} variant="ghost">
            Volver
          </BoardButton>
        )}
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

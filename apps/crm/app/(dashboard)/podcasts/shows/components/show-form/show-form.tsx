"use client";

import type { PodcastShowDto } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { LocaleTabs } from "@/components/content/locale-tabs";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  BoardFormCard,
  BoardFormDivider,
  BoardFormFooter,
  BoardFormSection,
  BoardFormSections,
} from "@/components/dashboard/board/board-form";
import { getChurchRoutePath } from "@/lib/church";
import type { SiteLocales } from "../../../types";
import { useSaveShow } from "../../hooks/useSaveShow";
import { useShowFormState } from "../../hooks/useShowFormState";
import type { HostOption } from "../../types";
import { hasShowErrors, incompleteShowLocales, validateShowForm } from "../../utils/showFormValues";
import { DeleteShowDialog } from "../delete-show-dialog";
import { ShowDetailsFields } from "../show-details-fields";
import { ShowTranslationFields } from "../show-translation-fields";

interface ShowFormProps {
  /** `null` creates a new show. */
  show: PodcastShowDto | null;
  site: SiteLocales;
  /** The people with the podcast host role. */
  hosts: readonly HostOption[];
  /** Orders of the existing shows: a new one goes after them. */
  existingOrders: readonly number[];
}

/** The hosts to offer: the people with the role plus the show's current ones, so none disappears. */
function mergeHostOptions(hosts: readonly HostOption[], show: PodcastShowDto | null): HostOption[] {
  const byId = new Map(hosts.map((host) => [host.id, host]));
  for (const current of show?.hosts ?? []) byId.set(current.id, current);
  return [...byId.values()];
}

/** Create or edit one show: its text in every language, hosts, order and cover. */
export function ShowForm({ show, site, hosts, existingOrders }: ShowFormProps) {
  const { locales, defaultLocale } = site;
  const router = useRouter();
  const { values, updateDetails, updateTranslation, updateName } = useShowFormState(
    show,
    locales,
    existingOrders,
  );
  const [activeLocale, setActiveLocale] = useState(defaultLocale);
  const [showErrors, setShowErrors] = useState(false);
  const { busy, save } = useSaveShow(show, defaultLocale);
  const errors = validateShowForm(values, defaultLocale);
  const activeValues = values.translations[activeLocale];
  const listPath = getChurchRoutePath("podcasts");

  async function submit(): Promise<void> {
    if (!hasShowErrors(errors)) {
      await save(values);
      return;
    }
    setShowErrors(true);
    toast.error("Revisa los campos marcados.");
    const firstWithErrors = locales.find((locale) => errors.translations[locale]);
    if (firstWithErrors) setActiveLocale(firstWithErrors);
  }

  return (
    <BoardFormCard
      subtitle="El nombre, la dirección y la descripción del programa en cada idioma."
      title={show ? "Editar programa" : "Nuevo programa"}
    >
      <BoardFormSections>
        <BoardFormSection>
          <LocaleTabs
            defaultLocale={defaultLocale}
            incompleteLocales={incompleteShowLocales(values, locales)}
            label="Idioma del programa"
            locales={locales}
            onChange={setActiveLocale}
            value={activeLocale}
          />
          {activeValues ? (
            <ShowTranslationFields
              disabled={busy}
              errors={showErrors ? (errors.translations[activeLocale] ?? {}) : {}}
              key={activeLocale}
              locale={activeLocale}
              onChange={(patch) => updateTranslation(activeLocale, patch)}
              onNameChange={(name) => updateName(activeLocale, name)}
              values={activeValues}
            />
          ) : null}
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <ShowDetailsFields
            disabled={busy}
            errors={showErrors ? errors : {}}
            hostOptions={mergeHostOptions(hosts, show)}
            onChange={updateDetails}
            values={values}
          />
        </BoardFormSection>
      </BoardFormSections>
      <BoardFormFooter>
        <BoardButton href={listPath} variant="ghost">
          Volver
        </BoardButton>
        {show ? (
          <DeleteShowDialog
            onDeleted={() => router.push(listPath)}
            showId={show.id}
            trigger={
              <BoardButton data-testid="show-delete" disabled={busy} variant="ghost">
                Eliminar programa
              </BoardButton>
            }
          />
        ) : null}
        <BoardButton
          data-testid="show-save"
          disabled={busy}
          onClick={() => void submit()}
          variant="primary"
        >
          {busy ? "Guardando…" : "Guardar"}
        </BoardButton>
      </BoardFormFooter>
    </BoardFormCard>
  );
}

"use client";

import type { SermonSeriesDto } from "@ancla/contracts";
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
import { useSaveSeries } from "../../hooks/useSaveSeries";
import { useSeriesFormState } from "../../hooks/useSeriesFormState";
import type { SiteLocales } from "../../types";
import {
  hasSeriesErrors,
  incompleteSeriesLocales,
  validateSeriesForm,
} from "../../utils/seriesFormValues";
import { DeleteSeriesDialog } from "../delete-series-dialog";
import { SeriesDetailsFields } from "../series-details-fields";
import { SeriesTranslationFields } from "../series-translation-fields";

interface SeriesFormProps {
  /** `null` creates a new series. */
  series: SermonSeriesDto | null;
  site: SiteLocales;
  /** Orders of the existing series: a new one goes after them. */
  existingOrders: readonly number[];
}

/** Create or edit one series: its text in every language, cover, planned total and order. */
export function SeriesForm({ series, site, existingOrders }: SeriesFormProps) {
  const { locales, defaultLocale } = site;
  const router = useRouter();
  const { values, updateDetails, updateTranslation, updateTitle } = useSeriesFormState(
    series,
    locales,
    existingOrders,
  );
  const [activeLocale, setActiveLocale] = useState(defaultLocale);
  const [showErrors, setShowErrors] = useState(false);
  const { busy, save } = useSaveSeries(series, defaultLocale);
  const errors = validateSeriesForm(values, defaultLocale);
  const activeValues = values.translations[activeLocale];
  const listPath = getChurchRoutePath("sermons", "series");

  async function submit(): Promise<void> {
    if (!hasSeriesErrors(errors)) {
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
      subtitle="El título, la dirección y la descripción de la serie en cada idioma."
      title={series ? "Editar serie" : "Nueva serie"}
    >
      <BoardFormSections>
        <BoardFormSection>
          <LocaleTabs
            defaultLocale={defaultLocale}
            incompleteLocales={incompleteSeriesLocales(values, locales)}
            label="Idioma de la serie"
            locales={locales}
            onChange={setActiveLocale}
            value={activeLocale}
          />
          {activeValues ? (
            <SeriesTranslationFields
              disabled={busy}
              errors={showErrors ? (errors.translations[activeLocale] ?? {}) : {}}
              key={activeLocale}
              locale={activeLocale}
              onChange={(patch) => updateTranslation(activeLocale, patch)}
              onTitleChange={(title) => updateTitle(activeLocale, title)}
              values={activeValues}
            />
          ) : null}
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <SeriesDetailsFields
            disabled={busy}
            errors={showErrors ? errors : {}}
            onChange={updateDetails}
            series={series}
            values={values}
          />
        </BoardFormSection>
      </BoardFormSections>
      <BoardFormFooter>
        <BoardButton href={listPath} variant="ghost">
          Volver
        </BoardButton>
        {series ? (
          <DeleteSeriesDialog
            onDeleted={() => router.push(listPath)}
            seriesId={series.id}
            trigger={
              <BoardButton data-testid="series-delete" disabled={busy} variant="ghost">
                Eliminar serie
              </BoardButton>
            }
          />
        ) : null}
        <BoardButton
          data-testid="series-save"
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

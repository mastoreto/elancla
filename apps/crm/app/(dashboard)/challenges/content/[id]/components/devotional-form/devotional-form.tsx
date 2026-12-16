"use client";

import {
  type ChallengeDevotionalDraftSnapshot,
  type ChallengeDevotionalListItemDto,
  type ChallengeQuestionBankDto,
  type EditorialStatusDto,
  type OpenQuestionListDto,
  PERMISSIONS,
  type QuestionRepetitionLevelDto,
} from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { LocaleTabs } from "@/components/content/locale-tabs";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import {
  BoardFormCard,
  BoardFormFooter,
  BoardFormSections,
} from "@/components/dashboard/board/board-form";
import { BoardTabs } from "@/components/dashboard/board/board-tabs";
import { EditorialStatusBar } from "@/components/editorial/editorial-status-bar";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import type { AuthorOption, ChallengeSite } from "../../../../types";
import { useDeleteDevotional } from "../../../hooks/useDeleteDevotional";
import { useSaveDevotionalDraft } from "../../hooks/useSaveDevotionalDraft";
import type {
  DevotionalFormValues,
  DevotionalTranslationValues,
  LinkableArticle,
} from "../../types";
import {
  hasDevotionalFormErrors,
  incompleteQuizLocale,
  toDevotionalFormValues,
  toDevotionalSnapshot,
  validateDevotionalForm,
  withTitle,
} from "../../utils/devotionalFormValues";
import { DevotionalDetailsCard } from "../devotional-details-card";
import { DevotionalOpenQuestions } from "../devotional-open-questions";
import { DevotionalQuestions } from "../devotional-questions";
import { DevotionalQuizCard } from "../devotional-quiz-card";
import { DevotionalTranslationFields } from "../devotional-translation-fields";

const devotionalFormChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
};

interface DevotionalFormProps {
  devotional: ChallengeDevotionalListItemDto;
  status: EditorialStatusDto;
  site: ChallengeSite;
  authors: readonly AuthorOption[];
  /** The other articles of the edition, for a quiz to be linked to one. */
  articles: readonly LinkableArticle[];
  /** The question bank of the day; `null` when the role cannot read it. */
  questions: ChallengeQuestionBankDto | null;
  /** The open questions of the day; `null` when the role cannot read them. */
  openQuestions: OpenQuestionListDto | null;
  /** The real repetition of the day by level; empty until people are served quizzes. */
  repetition: readonly QuestionRepetitionLevelDto[];
}

const DEVOTIONAL_TABS = [
  { value: "contenido", label: "Contenido" },
  { value: "preguntas", label: "Preguntas" },
] as const;
type DevotionalTab = (typeof DEVOTIONAL_TABS)[number]["value"];

/** The editor of a devotional, article or quiz: status bar, text by language and its details (D-61). */
export function DevotionalForm({
  devotional,
  status,
  site,
  authors,
  articles,
  questions,
  openQuestions,
  repetition,
}: DevotionalFormProps) {
  const devotionalId = devotional.id;
  const access = useAccess();
  const canEdit = can(access, PERMISSIONS.challenges.edit);
  const [values, setValues] = useState<DevotionalFormValues>(() =>
    toDevotionalFormValues((status.working ?? status.live)?.snapshot ?? null, site.locales),
  );
  const [newAuthors, setNewAuthors] = useState<AuthorOption[]>([]);
  const [activeLocale, setActiveLocale] = useState(site.defaultLocale);
  const [showErrors, setShowErrors] = useState(false);
  const [tab, setTab] = useState<DevotionalTab>("contenido");
  const { busy, save } = useSaveDevotionalDraft(devotionalId);
  const deletion = useDeleteDevotional(devotionalId);

  const errors = validateDevotionalForm(values, site.defaultLocale);
  const snapshot = () => toDevotionalSnapshot(values);
  const live = status.live?.snapshot as ChallengeDevotionalDraftSnapshot | undefined;
  const activeValues = values.translations[activeLocale];

  const update = (patch: Partial<DevotionalFormValues>) =>
    setValues((previous) => ({ ...previous, ...patch }));
  const updateTranslation = (
    change: (current: DevotionalTranslationValues) => DevotionalTranslationValues,
  ) =>
    setValues((previous) => {
      const current = previous.translations[activeLocale];
      if (!current) return previous;
      return {
        ...previous,
        translations: { ...previous.translations, [activeLocale]: change(current) },
      };
    });

  async function submit(): Promise<void> {
    const draftErrors = errors.translations[site.defaultLocale]?.title;
    if (draftErrors) {
      setShowErrors(true);
      setActiveLocale(site.defaultLocale);
      toast.error("El título es obligatorio en el idioma principal.");
      return;
    }
    // An unfinished quiz would be refused by the API: it has to be completed or removed first.
    const quizLocale = incompleteQuizLocale(values);
    if (quizLocale) {
      setShowErrors(true);
      setActiveLocale(quizLocale);
      toast.error("Completa el cuestionario o quítalo antes de guardar.");
      return;
    }
    if (hasDevotionalFormErrors(errors)) setShowErrors(true);
    await save(snapshot());
  }

  return (
    <div className={devotionalFormChallengesPage.container}>
      <EditorialStatusBar
        contentType="challenge-devotional"
        entityId={devotionalId}
        getSnapshot={snapshot}
        showSaveDraft={false}
        status={status}
      />
      {questions && values.kind === "article" ? (
        <BoardTabs
          items={[...DEVOTIONAL_TABS]}
          label="Partes del devocional"
          onValueChange={setTab}
          value={tab}
        />
      ) : null}
      {tab === "preguntas" && questions ? (
        <>
          <DevotionalQuestions
            bank={questions}
            canEdit={canEdit}
            devotionalId={devotionalId}
            repetition={repetition}
          />
          {openQuestions ? (
            <DevotionalOpenQuestions
              canEdit={canEdit}
              devotionalId={devotionalId}
              list={openQuestions}
            />
          ) : null}
        </>
      ) : (
        <>
          <BoardFormCard
            subtitle="El texto en cada idioma; los que faltan se muestran en el principal."
            title="Contenido"
          >
            <BoardFormSections>
              <LocaleTabs
                defaultLocale={site.defaultLocale}
                incompleteLocales={site.locales.filter(
                  (locale) => (values.translations[locale]?.title ?? "").trim() === "",
                )}
                label="Idioma del devocional"
                locales={site.locales}
                onChange={setActiveLocale}
                value={activeLocale}
              />
              {activeValues ? (
                <DevotionalTranslationFields
                  disabled={!canEdit}
                  errors={showErrors ? (errors.translations[activeLocale] ?? {}) : {}}
                  key={activeLocale}
                  kind={values.kind}
                  locale={activeLocale}
                  onChange={(patch) => updateTranslation((current) => ({ ...current, ...patch }))}
                  onTitleChange={(title) =>
                    updateTranslation((current) => withTitle(current, title))
                  }
                  slugLocked={Boolean(live?.translations?.[activeLocale]?.slug)}
                  values={activeValues}
                />
              ) : null}
            </BoardFormSections>
          </BoardFormCard>
          {activeValues ? (
            <DevotionalQuizCard
              disabled={!canEdit}
              error={showErrors ? errors.translations[activeLocale]?.quiz : undefined}
              key={`quiz-${activeLocale}`}
              kind={values.kind}
              locale={activeLocale}
              onChange={(quiz) => updateTranslation((current) => ({ ...current, quiz }))}
              questions={activeValues.quiz}
            />
          ) : null}
          <DevotionalDetailsCard
            articles={articles}
            authors={[...authors, ...newAuthors]}
            canAddAuthor={can(access, PERMISSIONS.people.create)}
            defaultLocale={site.defaultLocale}
            disabled={!canEdit}
            errors={errors.details}
            onAuthorCreated={(author) => {
              setNewAuthors((previous) => [...previous, author]);
              update({ authorProfileId: author.id });
            }}
            onChange={update}
            releaseAt={devotional.releaseAt}
            savedDay={devotional.day}
            showErrors={showErrors}
            timezone={site.timezone}
            values={values}
          />
        </>
      )}
      <BoardFormFooter>
        <BoardButton href={getChurchRoutePath("challenges", "content")} variant="ghost">
          Volver
        </BoardButton>
        {can(access, PERMISSIONS.challenges.delete) && !status.live ? (
          <BoardConfirmDialog
            description="El borrador se elimina. Un devocional publicado no se borra: se pausa."
            onConfirm={() => void deletion.remove()}
            title="Eliminar el devocional"
            trigger={
              <BoardButton disabled={deletion.busy} variant="outline">
                Eliminar
              </BoardButton>
            }
          />
        ) : null}
        {canEdit ? (
          <BoardButton
            data-testid="devotional-save-draft"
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

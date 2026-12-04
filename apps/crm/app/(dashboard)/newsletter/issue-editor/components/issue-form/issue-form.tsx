"use client";

import { type NewsletterIssueDto, PERMISSIONS } from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { LocaleTabs } from "@/components/content/locale-tabs";
import {
  BoardFormCard,
  BoardFormDivider,
  BoardFormSection,
  BoardFormSections,
} from "@/components/dashboard/board/board-form";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { useIssueFormState } from "../../hooks/useIssueFormState";
import { useSaveIssue } from "../../hooks/useSaveIssue";
import type { LivePostOption, SiteLocales } from "../../types";
import {
  hasIssueErrors,
  incompleteIssueLocales,
  validateIssueForm,
} from "../../utils/issueFormValues";
import { resolveIssueActions } from "../../utils/resolveIssueActions";
import { IssueActions } from "../issue-actions";
import { IssuePostsField } from "../issue-posts-field";
import { IssueStatusSummary } from "../issue-status-summary";
import { IssueTranslationFields } from "../issue-translation-fields";

interface IssueFormProps {
  /** `null` creates a new draft. */
  issue: NewsletterIssueDto | null;
  site: SiteLocales;
  /** The blog posts with a published version. */
  livePosts: readonly LivePostOption[];
}

/** Create or edit one issue: subject and body in every language, highlighted posts and actions. */
export function IssueForm({ issue, site, livePosts }: IssueFormProps) {
  const { locales, defaultLocale } = site;
  const access = useAccess();
  const { values, dirty, updateTranslation, addPost, removePost, movePost } = useIssueFormState(
    issue,
    locales,
  );
  const [activeLocale, setActiveLocale] = useState(defaultLocale);
  const [showErrors, setShowErrors] = useState(false);
  const { busy, save } = useSaveIssue(issue, defaultLocale);
  const plan = resolveIssueActions({
    issue,
    dirty,
    permissions: {
      create: can(access, PERMISSIONS.newsletter.create),
      edit: can(access, PERMISSIONS.newsletter.edit),
      publish: can(access, PERMISSIONS.newsletter.publish),
      delete: can(access, PERMISSIONS.newsletter.delete),
    },
  });
  const errors = validateIssueForm(values, defaultLocale);
  const activeValues = values.translations[activeLocale];
  const readOnly = !plan.editable || busy;

  async function submit(): Promise<void> {
    if (!hasIssueErrors(errors)) {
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
      subtitle="El asunto y el contenido en cada idioma, y los artículos que destacas. Cada suscriptor lo recibe en su idioma."
      title={issue ? "Envío del boletín" : "Nuevo envío"}
    >
      <BoardFormSections>
        {issue ? <IssueStatusSummary issue={issue} notice={plan.notice} /> : null}
        <BoardFormSection>
          <LocaleTabs
            defaultLocale={defaultLocale}
            incompleteLocales={incompleteIssueLocales(values, locales, defaultLocale)}
            label="Idioma del envío"
            locales={locales}
            onChange={setActiveLocale}
            value={activeLocale}
          />
          {activeValues ? (
            <IssueTranslationFields
              disabled={readOnly}
              errors={showErrors ? (errors.translations[activeLocale] ?? {}) : {}}
              key={activeLocale}
              locale={activeLocale}
              onChange={(patch) => updateTranslation(activeLocale, patch)}
              values={activeValues}
            />
          ) : null}
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <IssuePostsField
            disabled={readOnly}
            error={showErrors ? errors.posts : undefined}
            livePosts={livePosts}
            onAdd={addPost}
            onMove={movePost}
            onRemove={removePost}
            postIds={values.postIds}
          />
        </BoardFormSection>
      </BoardFormSections>
      <IssueActions
        activeLocale={activeLocale}
        issue={issue}
        listPath={getChurchRoutePath("newsletter")}
        onSave={() => void submit()}
        plan={plan}
        saving={busy}
      />
    </BoardFormCard>
  );
}

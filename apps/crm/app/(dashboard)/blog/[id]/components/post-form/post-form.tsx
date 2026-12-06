"use client";

import { type EditorialStatusDto, PERMISSIONS } from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { NewAuthorSheet } from "@/components/content/new-author-sheet";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardFormFooter } from "@/components/dashboard/board/board-form";
import { BoardTabs } from "@/components/dashboard/board/board-tabs";
import { EditorialStatusBar } from "@/components/editorial/editorial-status-bar";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { slugify } from "@/lib/slugify";
import { cn } from "@/lib/utils";
import { useSavePostDraft } from "../../hooks/useSavePostDraft";
import type {
  PostFormErrors,
  PostFormOptions,
  PostFormValues,
  PostTranslationValues,
  SiteLocales,
} from "../../types";
import { toPostFormValues, toPostSnapshot } from "../../utils/postFormValues";
import { findLocaleWithErrors, listTabsWithErrors, type PostTab } from "../../utils/postTabErrors";
import {
  hasPostFormErrors,
  type PostValidationMode,
  validatePostForm,
} from "../../utils/validatePostForm";
import { PostCoverCard } from "../post-cover-card";
import { PostDetailsCard } from "../post-details-card";
import { PostLocaleCard } from "../post-locale-card";
import { PostSeoFields } from "../post-seo-fields";
import { PostTranslationFields } from "../post-translation-fields";

function savedSeriesOf(status: EditorialStatusDto) {
  const { seriesId, seriesOrder } = (status.working ?? status.live)?.snapshot ?? {};
  return typeof seriesId === "string" && typeof seriesOrder === "number"
    ? { id: seriesId, position: seriesOrder }
    : undefined;
}

const postFormBlogPage = {
  container: cn("flex flex-col gap-[18px]"),
};

const NO_ERRORS: PostFormErrors = { translations: {}, general: {} };

const TABS: { value: PostTab; label: string }[] = [
  { value: "content", label: "Contenido" },
  { value: "details", label: "Detalles" },
  { value: "cover", label: "Portada" },
  { value: "seo", label: "SEO" },
];

/** The languages the live revision already published: their slugs are part of the URL. */
function publishedLocalesOf(status: EditorialStatusDto): string[] {
  const translations = status.live?.snapshot.translations;
  return typeof translations === "object" && translations !== null ? Object.keys(translations) : [];
}

interface PostFormProps {
  postId: string;
  status: EditorialStatusDto;
  site: SiteLocales;
  options: PostFormOptions;
}

export function PostForm({ postId, status, site, options }: PostFormProps) {
  const { locales, defaultLocale } = site;
  const access = useAccess();
  const canEdit = can(access, PERMISSIONS.blogPosts.edit);
  // With no draft in progress the next one starts from what is published.
  const [values, setValues] = useState<PostFormValues>(() => {
    const stored = toPostFormValues((status.working ?? status.live)?.snapshot ?? null, locales);
    // A creator with a person profile is the author without having to pick it.
    return {
      ...stored,
      authorProfileId: stored.authorProfileId || (options.creatorAuthorId ?? ""),
    };
  });
  const [newAuthors, setNewAuthors] = useState<PostFormOptions["authors"]>([]);
  const canAddAuthor = canEdit && !options.authorLocked && can(access, PERMISSIONS.people.create);
  const [activeLocale, setActiveLocale] = useState(defaultLocale);
  const [tab, setTab] = useState<PostTab>("content");
  // Which requirements the fields are marked against; none until the first attempt.
  const [errorMode, setErrorMode] = useState<PostValidationMode | null>(null);
  const { busy, save } = useSavePostDraft(postId);
  const publishedLocales = publishedLocalesOf(status);

  const errors = validatePostForm(values, defaultLocale, errorMode ?? "draft");
  const shownErrors = errorMode === null ? NO_ERRORS : errors;
  const invalidTabs = listTabsWithErrors(shownErrors);
  const activeValues = values.translations[activeLocale];
  const sentLocales = Object.keys(
    toPostSnapshot(values, defaultLocale).translations as Record<string, unknown>,
  );
  const incompleteLocales = locales.filter((locale) => !sentLocales.includes(locale));

  const updateDetails = (patch: Partial<PostFormValues>) =>
    setValues((previous) => ({ ...previous, ...patch }));

  const updateTranslation = (locale: string, patch: Partial<PostTranslationValues>) =>
    setValues((previous) => {
      const current = previous.translations[locale];
      if (!current) return previous;
      return {
        ...previous,
        translations: { ...previous.translations, [locale]: { ...current, ...patch } },
      };
    });

  // The slug follows the title until the user types one by hand.
  const updateTitle = (locale: string, title: string) =>
    setValues((previous) => {
      const current = previous.translations[locale];
      if (!current) return previous;
      const slug = current.slugEdited ? current.slug : slugify(title);
      return {
        ...previous,
        translations: { ...previous.translations, [locale]: { ...current, title, slug } },
      };
    });

  /** Marks what is missing for `mode`; whether there was nothing to mark. */
  function check(mode: PostValidationMode): boolean {
    const found = validatePostForm(values, defaultLocale, mode);
    setErrorMode(mode);
    if (!hasPostFormErrors(found)) return true;
    toast.error("Revisa los campos marcados.");
    // Stay on the open tab if it has something to fix; otherwise go to the first that does.
    const failing = listTabsWithErrors(found);
    const target = failing.includes(tab) ? tab : (failing[0] ?? tab);
    setTab(target);
    const locale = findLocaleWithErrors(found, target, locales);
    if (locale) setActiveLocale(locale);
    return false;
  }

  async function submit(): Promise<void> {
    if (check("draft")) await save(toPostSnapshot(values, defaultLocale));
  }

  return (
    <div className={postFormBlogPage.container}>
      <EditorialStatusBar
        contentType="blog-post"
        entityId={postId}
        getSnapshot={() => toPostSnapshot(values, defaultLocale)}
        showSaveDraft={false}
        status={status}
        validateBeforeAction={() => check("complete")}
      />
      <BoardTabs
        items={TABS.map((item) => ({ ...item, invalid: invalidTabs.includes(item.value) }))}
        label="Secciones del artículo"
        onValueChange={setTab}
        value={tab}
      />
      {/* Panels stay mounted: hiding them keeps the editor and any upload in progress. */}
      <div hidden={tab !== "content"} role="tabpanel">
        <PostLocaleCard
          activeLocale={activeLocale}
          incompleteLocales={incompleteLocales}
          onLocaleChange={setActiveLocale}
          site={site}
          subtitle="El título, la dirección y el texto del artículo en cada idioma."
          title="Contenido del artículo"
        >
          {activeValues ? (
            <PostTranslationFields
              disabled={!canEdit}
              errors={shownErrors.translations[activeLocale] ?? {}}
              key={activeLocale}
              locale={activeLocale}
              onChange={(patch) => updateTranslation(activeLocale, patch)}
              onTitleChange={(title) => updateTitle(activeLocale, title)}
              slugLocked={publishedLocales.includes(activeLocale)}
              values={activeValues}
            />
          ) : null}
        </PostLocaleCard>
      </div>
      <div hidden={tab !== "details"} role="tabpanel">
        <PostDetailsCard
          authorAction={
            canAddAuthor ? (
              <NewAuthorSheet
                defaultLocale={defaultLocale}
                onCreated={(author) => {
                  setNewAuthors((previous) => [...previous, author]);
                  updateDetails({ authorProfileId: author.id });
                }}
              />
            ) : null
          }
          disabled={!canEdit}
          errors={shownErrors.general}
          onChange={updateDetails}
          options={{ ...options, authors: [...options.authors, ...newAuthors] }}
          savedSeries={savedSeriesOf(status)}
          site={site}
          values={values}
        />
      </div>
      <div hidden={tab !== "cover"} role="tabpanel">
        <PostCoverCard
          cover={values.cover}
          disabled={!canEdit}
          error={shownErrors.general.cover}
          onChange={(patch) => updateDetails({ cover: { ...values.cover, ...patch } })}
        />
      </div>
      <div hidden={tab !== "seo"} role="tabpanel">
        <PostLocaleCard
          activeLocale={activeLocale}
          incompleteLocales={incompleteLocales}
          onLocaleChange={setActiveLocale}
          site={site}
          subtitle="Cómo se ve en los buscadores y al compartirlo, en cada idioma."
          title="SEO"
        >
          {activeValues ? (
            <PostSeoFields
              disabled={!canEdit}
              errors={shownErrors.translations[activeLocale] ?? {}}
              key={activeLocale}
              locale={activeLocale}
              onChange={(patch) => updateTranslation(activeLocale, patch)}
              values={activeValues}
            />
          ) : null}
        </PostLocaleCard>
      </div>
      <BoardFormFooter>
        <BoardButton href={getChurchRoutePath("blog")} variant="ghost">
          Volver
        </BoardButton>
        {canEdit ? (
          <BoardButton
            data-testid="post-save-draft"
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

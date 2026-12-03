"use client";

import type { ReactNode } from "react";
import { LocaleTabs } from "@/components/content/locale-tabs";
import { BoardFormCard, BoardFormSections } from "@/components/dashboard/board/board-form";
import type { SiteLocales } from "../../types";

interface PostLocaleCardProps {
  title: string;
  subtitle: string;
  site: SiteLocales;
  activeLocale: string;
  incompleteLocales: readonly string[];
  onLocaleChange: (locale: string) => void;
  children: ReactNode;
}

/** A card whose fields exist once per language. */
export function PostLocaleCard({
  title,
  subtitle,
  site,
  activeLocale,
  incompleteLocales,
  onLocaleChange,
  children,
}: PostLocaleCardProps) {
  return (
    <BoardFormCard subtitle={subtitle} title={title}>
      <BoardFormSections>
        <LocaleTabs
          defaultLocale={site.defaultLocale}
          incompleteLocales={incompleteLocales}
          label={`Idioma: ${title}`}
          locales={site.locales}
          onChange={onLocaleChange}
          value={activeLocale}
        />
        {children}
      </BoardFormSections>
    </BoardFormCard>
  );
}

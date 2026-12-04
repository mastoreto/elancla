"use client";

import {
  type NewsletterIssueDto,
  type NewsletterSubscriberCountsDto,
  type NewsletterSubscriberDto,
  PERMISSIONS,
} from "@ancla/contracts";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardTabs } from "@/components/dashboard/board/board-tabs";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import type { NewsletterTab } from "../../types";
import { IssuesTab } from "../issues-tab";
import { SubscribersTab } from "../subscribers-tab";

const newsletterListPageContentNewsletterPage = {
  container: cn("flex flex-col gap-[18px]"),
  intro: cn("flex flex-wrap items-center gap-4"),
  description: cn("min-w-60 flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
};

interface NewsletterListPageContentProps {
  issues: readonly NewsletterIssueDto[];
  subscribers: readonly NewsletterSubscriberDto[];
  counts: NewsletterSubscriberCountsDto;
  defaultLocale: string;
}

export function NewsletterListPageContent({
  issues,
  subscribers,
  counts,
  defaultLocale,
}: NewsletterListPageContentProps) {
  const access = useAccess();
  const [tab, setTab] = useState<NewsletterTab>("issues");

  return (
    <div className={newsletterListPageContentNewsletterPage.container}>
      <div className={newsletterListPageContentNewsletterPage.intro}>
        <span className={newsletterListPageContentNewsletterPage.description}>
          Los envíos del boletín y quienes lo reciben: su estado, el consentimiento de cada
          suscriptor y las bajas.
        </span>
        {can(access, PERMISSIONS.newsletter.create) ? (
          <BoardButton
            data-testid="newsletter-new"
            href={getChurchRoutePath("newsletter", "new")}
            variant="primary"
          >
            Nuevo envío
          </BoardButton>
        ) : null}
      </div>
      <BoardTabs
        items={[
          { value: "issues", label: "Envíos", count: issues.length },
          {
            value: "subscribers",
            label: "Suscriptores",
            count: counts.CONFIRMED + counts.PENDING + counts.UNSUBSCRIBED,
          },
        ]}
        label="Boletín"
        onValueChange={setTab}
        value={tab}
      />
      {tab === "issues" ? (
        <IssuesTab defaultLocale={defaultLocale} issues={issues} />
      ) : (
        <SubscribersTab counts={counts} subscribers={subscribers} />
      )}
    </div>
  );
}

"use client";

import type { SiteDto } from "@ancla/contracts";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { cn } from "@/lib/utils";
import { ChallengeSiteCard } from "../challenge-site-card";

const challengeSettingsPageContentChallengeSettingsPage = {
  container: cn("flex max-w-[720px] flex-col gap-[18px]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface ChallengeSettingsPageContentProps {
  /** `null` when the caller may not read the sites. */
  site: SiteDto | null;
}

/** The challenge's own settings: its public address (and with it, where Google sign-in returns). */
export function ChallengeSettingsPageContent({ site }: ChallengeSettingsPageContentProps) {
  return (
    <div
      className={challengeSettingsPageContentChallengeSettingsPage.container}
      data-testid="challenge-settings"
    >
      {site ? (
        <ChallengeSiteCard site={site} />
      ) : (
        <BoardCard>
          <p className={challengeSettingsPageContentChallengeSettingsPage.empty}>
            Tu rol no puede ver la configuración de los sitios.
          </p>
        </BoardCard>
      )}
    </div>
  );
}

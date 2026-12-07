"use client";

import { PERMISSIONS, type SiteDto } from "@ancla/contracts";
import { Globe } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { apiClient } from "@/lib/api/apiClient";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";

const challengeSiteCardSettingsPage = {
  card: cn("flex flex-col gap-3 p-5"),
  title: cn("font-display text-lg font-medium"),
  description: cn("text-[13.5px] leading-normal text-[var(--tinta-suave)]"),
  icon: cn("size-[18px] shrink-0 text-[var(--tinta-apagada)]"),
  footer: cn("flex justify-end"),
};

interface ChallengeSiteCardProps {
  /** `null` when the caller may not see the sites. */
  site: SiteDto | null;
}

/** The public URL of the summer challenge site: the main web links to it while an edition is active. */
export function ChallengeSiteCard({ site }: ChallengeSiteCardProps) {
  const router = useRouter();
  const access = useAccess();
  const canEdit = can(access, PERMISSIONS.site.edit);
  const [url, setUrl] = useState(site?.url ?? "");
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  if (site === null) return null;

  async function save() {
    setError(undefined);
    setIsSaving(true);
    const trimmed = url.trim();
    const response = await apiClient.sites[":kind"].$patch({
      param: { kind: "challenge" },
      json: { url: trimmed === "" ? null : trimmed },
    });
    setIsSaving(false);
    if (response.ok) {
      toast.success("Dirección del desafío guardada");
      router.refresh();
      return;
    }
    setError("Escribe una dirección completa, por ejemplo https://desafio.elancla.uy");
  }

  return (
    <BoardCard className={challengeSiteCardSettingsPage.card}>
      <h2 className={challengeSiteCardSettingsPage.title}>Sitio del Desafío de verano</h2>
      <p className={challengeSiteCardSettingsPage.description}>
        La dirección pública del desafío. El sitio principal enlaza a ella mientras haya una edición
        activa.
      </p>
      <BoardInput
        disabled={!canEdit}
        error={error}
        icon={<Globe aria-hidden="true" className={challengeSiteCardSettingsPage.icon} />}
        id="challenge-site-url"
        inputMode="url"
        label="Dirección"
        onChange={(event) => setUrl(event.target.value)}
        placeholder="https://desafio.elancla.uy"
        value={url}
      />
      {canEdit ? (
        <div className={challengeSiteCardSettingsPage.footer}>
          <BoardButton disabled={isSaving} onClick={() => void save()} variant="primary">
            {isSaving ? "Guardando..." : "Guardar dirección"}
          </BoardButton>
        </div>
      ) : null}
    </BoardCard>
  );
}

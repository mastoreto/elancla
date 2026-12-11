import type { ChallengeEditionDto, ChallengeEditionStatus } from "@ancla/contracts";
import type { StatusPillTone } from "@/components/dashboard/board/status-pill";

export const EDITION_STATUS_PILL = {
  live: { label: "Activa", tone: "green" },
  paused: { label: "Pausada", tone: "gold" },
  draft: { label: "Borrador", tone: "ink" },
  finished: { label: "Finalizada", tone: "rose" },
} satisfies Record<ChallengeEditionStatus, { label: string; tone: StatusPillTone }>;

const RELEASE_MODE_LABELS = {
  DAILY: "Día a día",
  ALL_AT_START: "Todos al inicio",
} satisfies Record<ChallengeEditionDto["releaseMode"], string>;

export const RELEASE_MODE_OPTIONS = (
  Object.keys(RELEASE_MODE_LABELS) as ChallengeEditionDto["releaseMode"][]
).map((value) => ({ value, label: RELEASE_MODE_LABELS[value] }));

/** "06:00" for hour 6. */
export function formatReleaseHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

/** "Día a día · 06:00": how and when the days of the edition go out. */
export function describeEditionRelease(
  edition: Pick<ChallengeEditionDto, "releaseMode" | "releaseHour">,
): string {
  return `${RELEASE_MODE_LABELS[edition.releaseMode]} · ${formatReleaseHour(edition.releaseHour)}`;
}

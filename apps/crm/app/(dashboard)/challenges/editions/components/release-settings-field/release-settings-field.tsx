"use client";

import { CHALLENGE_RELEASE_HOUR_MAX, type ChallengeReleaseMode } from "@ancla/contracts";
import { CalendarDays, Unlock } from "lucide-react";
import { BoardField } from "@/components/dashboard/board/board-field";
import { BoardSelect } from "@/components/dashboard/board/board-form";
import { SegmentedToggle } from "@/components/dashboard/board/segmented-toggle";
import { cn } from "@/lib/utils";
import { buildHourOptions } from "../../utils/hourOptions";

const releaseSettingsFieldChallengesPage = {
  container: cn("flex flex-col gap-4"),
  toggle: cn("flex"),
  hint: cn("text-xs leading-normal text-[var(--tinta-apagada)]"),
};

const HOUR_OPTIONS = buildHourOptions(CHALLENGE_RELEASE_HOUR_MAX);

const MODE_OPTIONS = [
  { value: "DAILY", label: "Día a día", icon: CalendarDays },
  { value: "ALL_AT_START", label: "Todos al inicio", icon: Unlock },
] satisfies { value: ChallengeReleaseMode; label: string; icon: typeof CalendarDays }[];

const MODE_HINTS = {
  DAILY: "El día 1 se libera al empezar la edición y cada día siguiente, a la misma hora.",
  ALL_AT_START: "Todo el contenido publicado se libera de una vez, al empezar la edición.",
} satisfies Record<ChallengeReleaseMode, string>;

interface ReleaseSettingsFieldProps {
  mode: ChallengeReleaseMode;
  hour: number;
  /** Zone of the church: the hour is read on its clock. */
  timezone: string;
  disabled?: boolean;
  onModeChange: (mode: ChallengeReleaseMode) => void;
  onHourChange: (hour: number) => void;
}

/** How the days of the edition are released and at what hour. */
export function ReleaseSettingsField({
  mode,
  hour,
  timezone,
  disabled,
  onModeChange,
  onHourChange,
}: ReleaseSettingsFieldProps) {
  return (
    <div className={releaseSettingsFieldChallengesPage.container}>
      <BoardField label="Liberación del contenido">
        <div className={releaseSettingsFieldChallengesPage.toggle}>
          <SegmentedToggle
            label="Liberación del contenido"
            onValueChange={(next) => {
              if (!disabled) onModeChange(next);
            }}
            options={MODE_OPTIONS}
            value={mode}
          />
        </div>
        <span className={releaseSettingsFieldChallengesPage.hint}>{MODE_HINTS[mode]}</span>
      </BoardField>
      <BoardSelect
        disabled={disabled}
        hint={`Hora de la iglesia (${timezone}).`}
        id="challenge-edition-release-hour"
        label="Hora de liberación"
        onValueChange={(next) => onHourChange(Number(next))}
        options={HOUR_OPTIONS}
        value={String(hour)}
      />
    </div>
  );
}

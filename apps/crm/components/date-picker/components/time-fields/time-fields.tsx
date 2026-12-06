"use client";

import { ClockIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const HOURS_IN_DAY = 24;
const MINUTES_IN_HOUR = 60;
const UNSET_PART = "00";

function twoDigits(count: number): string[] {
  return Array.from({ length: count }, (_, index) => String(index).padStart(2, "0"));
}

const HOURS = twoDigits(HOURS_IN_DAY);
// ponytail: every minute so any stored value round-trips; a step would need snapping rules.
const MINUTES = twoDigits(MINUTES_IN_HOUR);

const timeFieldsDatePicker = {
  container: cn("flex items-center gap-2 px-3 pb-1"),
  icon: cn("size-4 shrink-0 text-[var(--tinta-apagada)]"),
  select: cn(
    "h-9 rounded-xl bg-card px-2.5 text-sm tabular-nums",
    "shadow-[inset_0_0_0_1px_rgba(42,21,26,0.16)] outline-none",
    "focus-visible:shadow-[inset_0_0_0_1.5px_var(--granada),0_0_0_3px_var(--granada-100)]",
  ),
  separator: cn("font-bold text-[var(--tinta-apagada)]"),
};

interface TimeFieldsProps {
  /** `HH:mm`, or empty. */
  value: string;
  onChange: (value: string) => void;
}

/** Hour and minute selects, styled like the board controls. */
export function TimeFields({ value, onChange }: TimeFieldsProps) {
  const [hour = "", minute = ""] = value ? value.split(":") : [];
  return (
    <div className={timeFieldsDatePicker.container}>
      <ClockIcon aria-hidden="true" className={timeFieldsDatePicker.icon} />
      <select
        aria-label="Hora"
        className={timeFieldsDatePicker.select}
        onChange={(event) => onChange(`${event.target.value}:${minute || UNSET_PART}`)}
        value={hour}
      >
        <option disabled={true} value="">
          --
        </option>
        {HOURS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className={timeFieldsDatePicker.separator}>
        :
      </span>
      <select
        aria-label="Minutos"
        className={timeFieldsDatePicker.select}
        onChange={(event) => onChange(`${hour || UNSET_PART}:${event.target.value}`)}
        value={minute}
      >
        <option disabled={true} value="">
          --
        </option>
        {MINUTES.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

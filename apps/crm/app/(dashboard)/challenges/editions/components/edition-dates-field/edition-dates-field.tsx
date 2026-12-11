"use client";

import { CHALLENGE_YEAR_MAX, CHALLENGE_YEAR_MIN } from "@ancla/contracts";
import { format, parse } from "date-fns";
import { es as dateFnsEs } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { es } from "react-day-picker/locale";
import { BoardField, boardControlStyles } from "@/components/dashboard/board/board-field";
import { boardFormStyles } from "@/components/dashboard/board/board-form";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { type IsoDateRange, nextDateRange } from "../../utils/nextDateRange";

const ISO_DATE = "yyyy-MM-dd";
const SHOWN_DATE = "d MMM yyyy";
const START_MONTH = new Date(CHALLENGE_YEAR_MIN, 0);
const END_MONTH = new Date(CHALLENGE_YEAR_MAX, 11);
const MONTHS_SHOWN = 2;
// The shadcn Calendar formats the month dropdown with the browser locale; keep it in Spanish.
const CALENDAR_FORMATTERS = {
  formatMonthDropdown: (month: Date): string => format(month, "LLL", { locale: dateFnsEs }),
};

const editionDatesFieldChallengesPage = {
  trigger: cn(
    boardControlStyles.shell,
    "text-left outline-none disabled:cursor-not-allowed disabled:opacity-60",
    "aria-invalid:shadow-[inset_0_0_0_1.5px_var(--granada)]",
  ),
  placeholder: cn("text-[var(--tinta-apagada)]"),
  popover: cn("w-auto rounded-2xl p-0"),
};

function toDate(value: string): Date | undefined {
  return value === "" ? undefined : parse(value, ISO_DATE, new Date());
}

function formatRange({ startsOn, endsOn }: IsoDateRange): string | null {
  const from = toDate(startsOn);
  if (!from) return null;
  const to = toDate(endsOn);
  const shown = (date: Date) => format(date, SHOWN_DATE, { locale: dateFnsEs });
  return to ? `${shown(from)} – ${shown(to)}` : `${shown(from)} – …`;
}

interface EditionDatesFieldProps extends IsoDateRange {
  id: string;
  disabled?: boolean;
  error?: string;
  onChange: (range: IsoDateRange) => void;
}

/** Start and end of the edition in one range picker that opens on the current month. */
export function EditionDatesField({
  id,
  startsOn,
  endsOn,
  disabled,
  error,
  onChange,
}: EditionDatesFieldProps) {
  const [open, setOpen] = useState(false);
  const label = formatRange({ startsOn, endsOn });
  const pick = (day: Date) => {
    const next = nextDateRange({ startsOn, endsOn }, format(day, ISO_DATE));
    onChange(next);
    if (next.endsOn !== "") setOpen(false);
  };

  return (
    <BoardField htmlFor={id} label="Fechas">
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger asChild={true}>
          <button
            aria-invalid={Boolean(error) || undefined}
            className={editionDatesFieldChallengesPage.trigger}
            disabled={disabled}
            id={id}
            type="button"
          >
            <CalendarIcon aria-hidden="true" className={boardControlStyles.icon} />
            <span className={label ? undefined : editionDatesFieldChallengesPage.placeholder}>
              {label ?? "Elegir inicio y fin"}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className={editionDatesFieldChallengesPage.popover}>
          <Calendar
            autoFocus={true}
            captionLayout="dropdown"
            endMonth={END_MONTH}
            formatters={CALENDAR_FORMATTERS}
            locale={es}
            mode="range"
            numberOfMonths={MONTHS_SHOWN}
            onSelect={(_range, day) => pick(day)}
            selected={{ from: toDate(startsOn), to: toDate(endsOn) }}
            startMonth={START_MONTH}
          />
        </PopoverContent>
      </Popover>
      {error ? <span className={boardFormStyles.error}>{error}</span> : null}
    </BoardField>
  );
}

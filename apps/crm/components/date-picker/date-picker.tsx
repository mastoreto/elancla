"use client";

import { format } from "date-fns";
import { es as dateFnsEs } from "date-fns/locale";
import { CalendarIcon, ClockIcon } from "lucide-react";
import { useState } from "react";
import { es } from "react-day-picker/locale";
import { boardControlStyles } from "@/components/dashboard/board/board-field";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { TimeFields } from "./components/time-fields";
import {
  type DatePickerMode,
  type DateTimeParts,
  formatDisplayValue,
  joinValue,
  parseDateValue,
  splitValue,
  toDateValue,
} from "./utils/date-picker-value";

const FIRST_SELECTABLE_YEAR = 1990;
const YEARS_AHEAD = 10;
const START_MONTH = new Date(FIRST_SELECTABLE_YEAR, 0);
const END_MONTH = new Date(new Date().getFullYear() + YEARS_AHEAD, 11);
const MONTH_DROPDOWN_FORMAT = "LLL";
// The shadcn Calendar formats the month dropdown with the browser locale; keep it in Spanish.
const CALENDAR_FORMATTERS = {
  formatMonthDropdown: (month: Date): string =>
    format(month, MONTH_DROPDOWN_FORMAT, { locale: dateFnsEs }),
};

const PLACEHOLDERS = {
  date: "Elegir fecha",
  datetime: "Elegir fecha y hora",
  time: "Elegir hora",
} satisfies Record<DatePickerMode, string>;

export type DatePickerVariant = "board" | "input";

const datePickerStyles = {
  trigger: cn(
    "text-left outline-none disabled:cursor-not-allowed disabled:opacity-60",
    "aria-invalid:shadow-[inset_0_0_0_1.5px_var(--granada)]",
  ),
  variant: {
    board: cn(boardControlStyles.shell),
    input: cn(
      "flex h-9 w-full items-center gap-2 rounded-md border border-input bg-white px-3",
      "text-base shadow-xs md:text-sm dark:bg-input/30",
      "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring",
      "aria-invalid:border-destructive",
    ),
  } satisfies Record<DatePickerVariant, string>,
  icon: cn("size-[18px] shrink-0 text-[var(--tinta-apagada)]"),
  value: cn("min-w-0 flex-1 truncate"),
  placeholder: cn("text-[var(--tinta-apagada)]"),
  popover: cn("w-auto rounded-2xl p-0"),
  footer: cn("flex justify-end gap-2 border-t border-border px-3 py-2"),
  action: cn(
    "rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors",
    "hover:bg-[var(--oro-50)] disabled:opacity-40",
  ),
  done: cn("bg-primary text-primary-foreground hover:bg-primary/90"),
};

interface DatePickerPanelProps {
  mode: DatePickerMode;
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
}

/** Calendar and/or time selects, plus clear and done actions. */
function DatePickerPanel({ mode, value, onChange, onClose }: DatePickerPanelProps) {
  const parts = splitValue(value, mode);
  const selected = parseDateValue(parts.date);
  const update = (next: Partial<DateTimeParts>): void =>
    onChange(joinValue({ ...parts, ...next }, mode));
  const selectDay = (day: Date): void => {
    update({ date: toDateValue(day) });
    if (mode === "date") onClose();
  };
  return (
    <>
      {mode === "time" ? null : (
        <Calendar
          autoFocus={true}
          captionLayout="dropdown"
          defaultMonth={selected}
          endMonth={END_MONTH}
          formatters={CALENDAR_FORMATTERS}
          locale={es}
          mode="single"
          onSelect={selectDay}
          required={true}
          selected={selected}
          startMonth={START_MONTH}
        />
      )}
      {mode === "date" ? null : (
        <TimeFields onChange={(time) => update({ time })} value={parts.time} />
      )}
      <div className={datePickerStyles.footer}>
        <button
          className={datePickerStyles.action}
          disabled={!value}
          onClick={() => {
            onChange("");
            onClose();
          }}
          type="button"
        >
          Limpiar
        </button>
        {mode === "date" ? null : (
          <button
            className={cn(datePickerStyles.action, datePickerStyles.done)}
            onClick={onClose}
            type="button"
          >
            Listo
          </button>
        )}
      </div>
    </>
  );
}

export interface DatePickerProps {
  id?: string;
  /** Submits the value with a plain form through a hidden input. */
  name?: string;
  mode?: DatePickerMode;
  /** Same format as the native input of the mode: `yyyy-MM-dd`, `yyyy-MM-ddTHH:mm` or `HH:mm`. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  variant?: DatePickerVariant;
  className?: string;
  "data-testid"?: string;
}

/** The app's date, datetime and time picker: a field-like trigger that opens a Spanish calendar. */
export function DatePicker({
  mode = "date",
  variant = "board",
  value,
  defaultValue = "",
  onValueChange,
  name,
  invalid,
  className,
  ...triggerProps
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const current = value ?? uncontrolledValue;
  const commit = (next: string): void => {
    if (value === undefined) setUncontrolledValue(next);
    onValueChange?.(next);
  };
  const label = formatDisplayValue(current, mode);
  const Icon = mode === "time" ? ClockIcon : CalendarIcon;
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild={true}>
        <button
          aria-invalid={invalid || undefined}
          className={cn(datePickerStyles.trigger, datePickerStyles.variant[variant], className)}
          type="button"
          {...triggerProps}
        >
          <Icon aria-hidden="true" className={datePickerStyles.icon} />
          <span className={cn(datePickerStyles.value, !label && datePickerStyles.placeholder)}>
            {label ?? PLACEHOLDERS[mode]}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className={datePickerStyles.popover}>
        <DatePickerPanel
          mode={mode}
          onChange={commit}
          onClose={() => setOpen(false)}
          value={current}
        />
      </PopoverContent>
      {name ? <input name={name} type="hidden" value={current} /> : null}
    </Popover>
  );
}

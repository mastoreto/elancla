"use client";

import { format, parseISO } from "date-fns";
import type { DateRange } from "react-day-picker";
import { DateRangePill } from "@/components/dashboard/board/date-range-pill";

const ISO_DAY = "yyyy-MM-dd";

interface PeriodFilterProps {
  from: string | undefined;
  to: string | undefined;
  onChange: (period: { from: string | undefined; to: string | undefined }) => void;
}

function toRange(from: string | undefined, to: string | undefined): DateRange | undefined {
  if (!from) return undefined;
  return { from: parseISO(from), to: to ? parseISO(to) : undefined };
}

/** The operation-date range of the list, kept in the address as two `YYYY-MM-DD` days. */
export function PeriodFilter({ from, to, onChange }: PeriodFilterProps) {
  return (
    <DateRangePill
      onChange={(range) => {
        // A single clicked day is a one-day period.
        const start = range?.from ? format(range.from, ISO_DAY) : undefined;
        const end = range?.to ? format(range.to, ISO_DAY) : start;
        onChange({ from: start, to: end });
      }}
      value={toRange(from, to)}
    />
  );
}

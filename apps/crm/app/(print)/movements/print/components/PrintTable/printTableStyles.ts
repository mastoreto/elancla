import { cn } from "@/lib/utils";

/** The look of the tables of every printed document: dense, ruled, header repeated per sheet. */
export const printTableStyles = {
  table: cn("w-full border-collapse text-[10.5px] leading-snug"),
  head: cn("border-y border-black bg-neutral-100 text-left"),
  headCell: cn("px-1.5 py-1 font-bold"),
  row: cn("break-inside-avoid border-b border-neutral-300"),
  cell: cn("px-1.5 py-1 align-top"),
  numeric: cn("text-right font-code tabular-nums whitespace-nowrap"),
  emphasis: cn("font-bold"),
  summaryRow: cn("break-inside-avoid border-b border-neutral-400 bg-neutral-50 font-bold"),
  muted: cn("block text-[9.5px] text-neutral-600"),
  voided: cn("text-neutral-500 line-through"),
  tag: cn("ml-1 rounded-sm bg-neutral-200 px-1 text-[9px] font-bold uppercase no-underline"),
  caption: cn("mb-1 text-left text-[12px] font-bold"),
};

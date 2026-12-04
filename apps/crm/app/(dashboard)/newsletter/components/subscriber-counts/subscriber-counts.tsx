import type { NewsletterSubscriberCountsDto } from "@ancla/contracts";
import { formatCount } from "@/lib/format-content";
import { cn } from "@/lib/utils";

const subscriberCountsNewsletterPage = {
  container: cn("grid grid-cols-1 gap-3 sm:grid-cols-3"),
  tile: cn("flex flex-col gap-1 rounded-[22px] bg-card px-5 py-4 shadow-(--sombra)"),
  label: cn("text-[13px] font-semibold text-[var(--tinta-suave)]"),
  value: cn("font-display text-3xl leading-none font-semibold tabular-nums"),
};

const TILES = [
  { status: "CONFIRMED", label: "Confirmados", testId: "subscriber-count-confirmed" },
  { status: "PENDING", label: "Pendientes", testId: "subscriber-count-pending" },
  { status: "UNSUBSCRIBED", label: "Dados de baja", testId: "subscriber-count-unsubscribed" },
] as const satisfies readonly {
  status: keyof NewsletterSubscriberCountsDto;
  label: string;
  testId: string;
}[];

interface SubscriberCountsProps {
  counts: NewsletterSubscriberCountsDto;
}

/** Totals per state of the whole list (not of the filtered one). */
export function SubscriberCounts({ counts }: SubscriberCountsProps) {
  return (
    <dl className={subscriberCountsNewsletterPage.container}>
      {TILES.map((tile) => (
        <div className={subscriberCountsNewsletterPage.tile} key={tile.status}>
          <dt className={subscriberCountsNewsletterPage.label}>{tile.label}</dt>
          <dd className={subscriberCountsNewsletterPage.value} data-testid={tile.testId}>
            {formatCount(counts[tile.status])}
          </dd>
        </div>
      ))}
    </dl>
  );
}

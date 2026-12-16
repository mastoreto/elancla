import type { FiscalYearCloseDto } from "@ancla/contracts";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

const DATE_FORMAT = "d 'de' MMMM 'de' yyyy";

const fiscalYearBannerSettingsPage = {
  container: cn("flex items-start gap-2.5 rounded-[18px] bg-secondary px-4 py-3.5 text-[13.5px]"),
  icon: cn("mt-0.5 size-4 shrink-0"),
  text: cn("flex flex-col gap-0.5 text-[var(--tinta-suave)]"),
  title: cn("font-bold text-foreground"),
};

interface FiscalYearBannerProps {
  close: FiscalYearCloseDto;
}

/** The year the assembly closed: its date, minutes and who recorded it. */
export function FiscalYearBanner({ close }: FiscalYearBannerProps) {
  const assembly = format(parseISO(close.assemblyDate), DATE_FORMAT, { locale: es });
  return (
    <div className={fiscalYearBannerSettingsPage.container} data-testid="fiscal-year-banner">
      <Lock aria-hidden="true" className={fiscalYearBannerSettingsPage.icon} />
      <div className={fiscalYearBannerSettingsPage.text}>
        <span className={fiscalYearBannerSettingsPage.title}>Ejercicio {close.year} cerrado</span>
        <span>
          Aprobado por la asamblea del {assembly} · {close.minutesReference}
        </span>
        {close.recordedByName ? <span>Asentado por {close.recordedByName}</span> : null}
      </div>
    </div>
  );
}

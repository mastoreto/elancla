"use client";

import {
  ANNOUNCEMENT_PRIORITY_DEFAULT,
  ANNOUNCEMENT_PRIORITY_MAX,
  ANNOUNCEMENT_PRIORITY_MIN,
} from "@ancla/contracts";
import {
  BoardFormCard,
  BoardFormRow,
  BoardFormSection,
  BoardFormSections,
  BoardInput,
} from "@/components/dashboard/board/board-form";
import type { AnnouncementFormErrors, AnnouncementFormValues } from "../../types";

interface AnnouncementPeriodCardProps {
  values: AnnouncementFormValues;
  errors: Pick<AnnouncementFormErrors, "general">;
  /** IANA zone the dates are written in. */
  timezone: string;
  disabled: boolean;
  onChange: (patch: Partial<AnnouncementFormValues>) => void;
}

/** When the announcement is shown and which goes first: the period and the priority. */
export function AnnouncementPeriodCard({
  values,
  errors,
  timezone,
  disabled,
  onChange,
}: AnnouncementPeriodCardProps) {
  return (
    <BoardFormCard
      subtitle={`Las fechas van en la hora de la iglesia (${timezone}). Fuera del período el aviso no se muestra.`}
      title="Período y prioridad"
    >
      <BoardFormSections>
        <BoardFormSection>
          <BoardFormRow columns={2}>
            <BoardInput
              data-testid="announcement-starts-at"
              disabled={disabled}
              error={errors.general.startsAt}
              id="announcement-starts-at"
              label="Empieza"
              onChange={(event) => onChange({ startsAt: event.target.value })}
              type="datetime-local"
              value={values.startsAt}
            />
            <BoardInput
              data-testid="announcement-ends-at"
              disabled={disabled}
              error={errors.general.endsAt}
              id="announcement-ends-at"
              label="Termina"
              onChange={(event) => onChange({ endsAt: event.target.value })}
              type="datetime-local"
              value={values.endsAt}
            />
          </BoardFormRow>
          <BoardInput
            data-testid="announcement-priority"
            disabled={disabled}
            error={errors.general.priority}
            hint={`De ${ANNOUNCEMENT_PRIORITY_MIN} a ${ANNOUNCEMENT_PRIORITY_MAX}: el de mayor prioridad se muestra primero (por defecto ${ANNOUNCEMENT_PRIORITY_DEFAULT}).`}
            id="announcement-priority"
            inputMode="numeric"
            label="Prioridad"
            onChange={(event) => onChange({ priority: event.target.value })}
            value={values.priority}
          />
        </BoardFormSection>
      </BoardFormSections>
    </BoardFormCard>
  );
}

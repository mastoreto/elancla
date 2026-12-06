"use client";

import { BoardDateInput } from "@/components/dashboard/board/board-date-input";
import {
  BoardFormRow,
  BoardFormSection,
  BoardSwitchRow,
} from "@/components/dashboard/board/board-form";
import type { EventFormErrors, EventFormValues } from "../../types";

type EventWhenValues = Pick<
  EventFormValues,
  "startDate" | "startTime" | "endDate" | "endTime" | "allDay"
>;

interface EventWhenFieldsProps {
  values: EventWhenValues;
  errors: EventFormErrors["general"];
  disabled: boolean;
  onChange: (patch: Partial<EventWhenValues>) => void;
}

/** Start and end date, their hours, and whether the event lasts all day (then there are no hours). */
export function EventWhenFields({ values, errors, disabled, onChange }: EventWhenFieldsProps) {
  return (
    <BoardFormSection>
      <BoardSwitchRow
        checked={values.allDay}
        disabled={disabled}
        hint="Sin hora de inicio ni de fin."
        onCheckedChange={(allDay) => onChange({ allDay })}
        title="Todo el día"
      />
      <BoardFormRow>
        <BoardDateInput
          data-testid="event-start-date"
          disabled={disabled}
          error={errors.startDate}
          id="event-start-date"
          label="Fecha de inicio"
          onValueChange={(value) => onChange({ startDate: value })}
          value={values.startDate}
        />
        {values.allDay ? null : (
          <BoardDateInput
            data-testid="event-start-time"
            disabled={disabled}
            error={errors.startTime}
            id="event-start-time"
            label="Hora de inicio"
            onValueChange={(value) => onChange({ startTime: value })}
            mode="time"
            value={values.startTime}
          />
        )}
      </BoardFormRow>
      <BoardFormRow>
        <BoardDateInput
          data-testid="event-end-date"
          disabled={disabled}
          error={errors.endDate}
          hint="Opcional: déjala vacía si termina el mismo día."
          id="event-end-date"
          label="Fecha de fin"
          onValueChange={(value) => onChange({ endDate: value })}
          value={values.endDate}
        />
        {values.allDay ? null : (
          <BoardDateInput
            data-testid="event-end-time"
            disabled={disabled}
            error={errors.endTime}
            id="event-end-time"
            label="Hora de fin"
            onValueChange={(value) => onChange({ endTime: value })}
            mode="time"
            value={values.endTime}
          />
        )}
      </BoardFormRow>
    </BoardFormSection>
  );
}

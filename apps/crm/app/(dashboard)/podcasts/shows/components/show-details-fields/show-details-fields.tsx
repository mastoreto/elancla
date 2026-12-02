"use client";

import { BoardInput } from "@/components/dashboard/board/board-form";
import type { HostOption, ShowFormErrors, ShowFormValues } from "../../types";
import { HostPicker } from "../host-picker";
import { ShowCoverField } from "../show-cover-field";

interface ShowDetailsFieldsProps {
  values: ShowFormValues;
  errors: Pick<ShowFormErrors, "order" | "hosts">;
  disabled: boolean;
  hostOptions: readonly HostOption[];
  onChange: (patch: Partial<Pick<ShowFormValues, "order" | "cover" | "hostIds">>) => void;
}

/** What does not change with the language: hosts, order and cover. */
export function ShowDetailsFields({
  values,
  errors,
  disabled,
  hostOptions,
  onChange,
}: ShowDetailsFieldsProps) {
  return (
    <>
      <HostPicker
        disabled={disabled}
        error={errors.hosts}
        onChange={(hostIds) => onChange({ hostIds })}
        options={hostOptions}
        selectedIds={values.hostIds}
      />
      <BoardInput
        data-testid="show-order"
        disabled={disabled}
        error={errors.order}
        hint="Los números más bajos salen primero."
        id="show-order"
        inputMode="numeric"
        label="Orden"
        onChange={(event) => onChange({ order: event.target.value })}
        value={values.order}
      />
      <ShowCoverField
        cover={values.cover}
        disabled={disabled}
        onChange={(cover) => onChange({ cover })}
      />
    </>
  );
}

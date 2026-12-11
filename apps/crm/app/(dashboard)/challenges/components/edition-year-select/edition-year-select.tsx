"use client";

import type { ChallengeEditionDto } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { FilterSelect } from "@/components/dashboard/board/filter-select";

interface EditionYearSelectProps {
  editions: readonly ChallengeEditionDto[];
  selected: ChallengeEditionDto;
  /** Page the choice applies to; the year goes in its `?edicion=`. */
  route: string;
}

/** Picks the edition by year; the address keeps the choice (`?edicion=2027`). */
export function EditionYearSelect({ editions, selected, route }: EditionYearSelectProps) {
  const router = useRouter();

  return (
    <FilterSelect
      label="Año de la edición"
      onValueChange={(year) => router.push(`${route}?edicion=${year}`)}
      options={editions.map((edition) => ({
        value: String(edition.year),
        label: String(edition.year),
      }))}
      value={String(selected.year)}
    />
  );
}

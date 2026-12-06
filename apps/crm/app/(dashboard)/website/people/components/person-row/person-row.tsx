import type { PersonProfileDto } from "@ancla/contracts";
import Link from "next/link";
import { BoardTableRow, boardTableRowLinkClass } from "@/components/dashboard/board/board-table";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { PERSON_CONTEXT_LABELS } from "../../data/personContextLabels";
import { summarizePersonRoles } from "../../utils/summarizePersonRoles";
import { PersonAvatar } from "../person-avatar";

/** Shared by the table head and every row so the columns stay aligned. */
export const PEOPLE_TABLE_COLUMNS = "minmax(0,1.4fr) minmax(0,2fr)";
export const PEOPLE_TABLE_HEADERS = ["Persona", "Roles"];

const personRowWebsitePage = {
  person: cn("flex min-w-0 basis-full items-center gap-3 sm:basis-auto"),
  name: cn("truncate text-[15px] font-bold", boardTableRowLinkClass),
  roles: cn("flex flex-wrap items-center gap-1.5"),
  noRoles: cn("text-[13px] text-[var(--tinta-apagada)]"),
};

interface PersonRowProps {
  person: PersonProfileDto;
  defaultLocale: string;
}

/** One person of the table: avatar and name, and the roles they have and whether they show. */
export function PersonRow({ person, defaultLocale }: PersonRowProps) {
  const roles = summarizePersonRoles(person, defaultLocale);
  return (
    <BoardTableRow columns={PEOPLE_TABLE_COLUMNS}>
      <span className={personRowWebsitePage.person}>
        <PersonAvatar name={person.name} photo={person.photo} />
        <Link
          className={personRowWebsitePage.name}
          href={getChurchRoutePath("website", "people", person.id)}
        >
          {person.name}
        </Link>
      </span>
      {roles.length === 0 ? (
        <span className={personRowWebsitePage.noRoles}>Sin roles</span>
      ) : (
        <span className={personRowWebsitePage.roles}>
          {roles.map((role) => (
            <StatusPill key={role.context} tone={role.visible ? "gold" : "ink"}>
              {PERSON_CONTEXT_LABELS[role.context]}
              {role.title ? ` · ${role.title}` : ""}
              {role.visible ? "" : " · Oculto"}
            </StatusPill>
          ))}
        </span>
      )}
    </BoardTableRow>
  );
}

"use client";

import type { PersonProfileDto } from "@ancla/contracts";
import { PERMISSIONS, PERSON_BIO_MAX_LENGTH, PERSON_NAME_MAX_LENGTH } from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { LocalizedTextField } from "@/components/content/localized-text-field";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  BoardFormCard,
  BoardFormDivider,
  BoardFormFooter,
  BoardFormSection,
  BoardFormSections,
  BoardInput,
} from "@/components/dashboard/board/board-form";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { PERSON_CONTEXT_LABELS } from "../../data/personContextLabels";
import { usePersonProfileActions } from "../../hooks/usePersonProfileActions";
import type { LinkableUser, PersonFormValues, SiteLocales } from "../../types";
import { toPersonFormValues, toUpsertPersonBody } from "../../utils/personFormValues";
import { hasFormErrors, validatePersonForm } from "../../utils/validatePersonForm";
import { MinistryRolesSection } from "../ministry-roles-section";
import { PersonDeleteButton } from "../person-delete-button";
import { PersonPhotoField } from "../person-photo-field";
import { PersonUserField } from "../person-user-field";
import { RoleSection } from "../role-section";

interface PersonFormProps {
  /** `null` creates a new person. */
  person: PersonProfileDto | null;
  site: SiteLocales;
  users: readonly LinkableUser[];
}

export function PersonForm({ person, site, users }: PersonFormProps) {
  const access = useAccess();
  const [values, setValues] = useState<PersonFormValues>(() =>
    toPersonFormValues(person, site.locales),
  );
  const [showErrors, setShowErrors] = useState(false);
  const { busy, save, remove } = usePersonProfileActions(person?.id ?? null);

  const canEdit = can(access, person ? PERMISSIONS.people.edit : PERMISSIONS.people.create);
  const canDelete = person !== null && can(access, PERMISSIONS.people.delete);
  const errors = validatePersonForm(values, site);
  const visibleErrors = showErrors ? errors : {};

  const update = (patch: Partial<PersonFormValues>) =>
    setValues((previous) => ({ ...previous, ...patch }));

  async function submit(): Promise<void> {
    if (hasFormErrors(errors)) {
      setShowErrors(true);
      toast.error("Revisa los campos marcados.");
      return;
    }
    await save(toUpsertPersonBody(values, site.locales));
  }

  return (
    <BoardFormCard
      subtitle="Cómo aparece esta persona en el sitio público."
      title={person ? person.name : "Nueva persona"}
    >
      <BoardFormSections>
        <BoardFormSection>
          <BoardInput
            disabled={!canEdit}
            error={visibleErrors.name}
            id="person-name"
            label="Nombre"
            maxLength={PERSON_NAME_MAX_LENGTH}
            onChange={(event) => update({ name: event.target.value })}
            value={values.name}
          />
          <PersonPhotoField
            canEdit={canEdit}
            onChange={(photo) => update({ photo })}
            personName={values.name}
            photo={values.photo}
          />
          <PersonUserField
            disabled={!canEdit}
            onChange={(userId) => update({ userId })}
            userId={values.userId}
            users={users}
          />
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <LocalizedTextField
            {...site}
            disabled={!canEdit}
            error={visibleErrors.bio}
            id="person-bio"
            label="Biografía"
            maxLength={PERSON_BIO_MAX_LENGTH}
            multiline={true}
            onChange={(locale, value) => update({ bios: { ...values.bios, [locale]: value } })}
            tabsLabel="Idioma de la biografía"
            values={values.bios}
          />
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <RoleSection
            {...site}
            disabled={!canEdit}
            assignLabel="Forma parte del equipo"
            hint="Aparece en la sección de equipo del sitio."
            id="person-team"
            onChange={(team) => update({ team })}
            orderError={visibleErrors.order}
            role={values.team}
            title="Equipo"
            titleError={visibleErrors.teamTitle}
          />
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <RoleSection
            {...site}
            disabled={!canEdit}
            assignLabel="Firma artículos del blog"
            hint="Se puede elegir como autor de un artículo. Las estadísticas se muestran en su tarjeta de autor."
            id="person-blog-author"
            onChange={(blogAuthor) => update({ blogAuthor })}
            orderError={visibleErrors.blogAuthorOrder}
            role={values.blogAuthor}
            statsError={visibleErrors.blogAuthorStats}
            title={PERSON_CONTEXT_LABELS["blog-author"]}
            titleError={visibleErrors.blogAuthorTitle}
            withStats={true}
          />
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <RoleSection
            {...site}
            disabled={!canEdit}
            assignLabel="Predica sermones"
            hint="Se puede elegir como predicador de un sermón."
            id="person-preacher"
            onChange={(preacher) => update({ preacher })}
            orderError={visibleErrors.preacherOrder}
            role={values.preacher}
            title={PERSON_CONTEXT_LABELS.preacher}
            titleError={visibleErrors.preacherTitle}
          />
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <RoleSection
            {...site}
            disabled={!canEdit}
            assignLabel="Conduce podcasts"
            hint="Se puede elegir como conductor de un programa de podcast."
            id="person-podcast-host"
            onChange={(podcastHost) => update({ podcastHost })}
            orderError={visibleErrors.podcastHostOrder}
            role={values.podcastHost}
            title={PERSON_CONTEXT_LABELS["podcast-host"]}
            titleError={visibleErrors.podcastHostTitle}
          />
        </BoardFormSection>
        {person && person.ministryRoles.length > 0 ? (
          <>
            <BoardFormDivider />
            <BoardFormSection>
              <MinistryRolesSection
                defaultLocale={site.defaultLocale}
                roles={person.ministryRoles}
              />
            </BoardFormSection>
          </>
        ) : null}
      </BoardFormSections>
      <BoardFormFooter>
        {canDelete && person ? (
          <PersonDeleteButton
            disabled={busy}
            onConfirm={() => void remove()}
            personName={person.name}
          />
        ) : null}
        <BoardButton href={getChurchRoutePath("website", "people")} variant="ghost">
          Volver
        </BoardButton>
        {canEdit ? (
          <BoardButton disabled={busy} onClick={() => void submit()} variant="primary">
            {busy ? "Guardando…" : "Guardar"}
          </BoardButton>
        ) : null}
      </BoardFormFooter>
    </BoardFormCard>
  );
}

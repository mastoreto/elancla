"use client";

import type {
  EditorialSettingsDto,
  InvitationDto,
  MeDto,
  MinistryDto,
  RoleDto,
  SiteDto,
  SiteKeyDto,
  UserDto,
} from "@ancla/contracts";
import { PERMISSIONS } from "@ancla/contracts";
import { Check, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardTabs } from "@/components/dashboard/board/board-tabs";
import { useAccess } from "@/lib/authz/AccessProvider";
import { canAny } from "@/lib/authz/can";
import { SETTINGS_TAB_PERMISSIONS, TREASURY_SETTINGS_TABS } from "@/lib/authz/routePermissions";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import type { NotificationSettings, SettingsTabValue, TreasuryConfigData } from "../types";
import { AccountPanel } from "./account-panel";
import { ChurchIdentityCard } from "./church-identity-card";
import { CreateSiteKeyDialog } from "./create-site-key-dialog";
import { EditorialSettingsPanel } from "./editorial-settings-panel";
import { InvitationsPanel } from "./invitations-panel";
import { InviteDialog } from "./invite-dialog";
import { NotificationsPanel } from "./notifications-panel";
import { RolesPanel } from "./roles-panel";
import { SiteKeysCard } from "./site-keys-card";
import { TreasuryAccountsPanel } from "./TreasuryAccountsPanel";
import { TreasuryCategoriesPanel } from "./TreasuryCategoriesPanel";
import { TreasuryCurrenciesCard } from "./TreasuryCurrenciesCard";
import { TreasuryFundsCard } from "./TreasuryFundsCard";
import { TreasuryLegalCard } from "./TreasuryLegalCard";
import { TreasuryPeriodsPanel } from "./TreasuryPeriodsPanel";
import { TreasurySettingsCard } from "./TreasurySettingsCard";
import { UserDialog } from "./user-dialog";
import { UsersPanel } from "./users-panel";

const INTRO: Record<SettingsTabValue, string> = {
  users: "Usuarios, identidad, cuentas, monedas y reglas de la iglesia.",
  church: "Nombre e identidad de la iglesia.",
  accounts: "Dónde está el dinero: efectivo, caja fuerte y cuentas bancarias.",
  currencies: "Las monedas en las que se llevan las cuentas y los movimientos.",
  legal: "RUT, personería y domicilio legal que se imprimen en tesorería y en los comprobantes.",
  categories: "Los rubros con los que se clasifican los ingresos y los egresos.",
  funds: "De quién es el dinero: el fondo general y uno por ministerio.",
  treasury:
    "Fecha de arranque, quórum de aprobación, años de conservación y cierre de meses y ejercicios.",
  roles: "Roles con permisos claros para limitar alcance, aprobaciones y auditoría.",
  website: "Claves con las que el sitio público lee el contenido de la iglesia.",
  editorial: "Quién revisa el contenido antes de publicarlo y a quién se le exige revisión.",
  notifications: "Elige qué avisos recibe tu equipo y por qué canal.",
  audit: "Registro inalterable de lo que ocurre en el sistema.",
  account: "Tu perfil, tus métodos de acceso y la verificación en dos pasos.",
};

const TREASURY_TAB_LABELS: Record<(typeof TREASURY_SETTINGS_TABS)[number], string> = {
  accounts: "Cuentas",
  currencies: "Monedas",
  legal: "RUT y datos fiscales",
  categories: "Rubros",
  funds: "Fondos",
  treasury: "Reglas y cierres",
};

function isTreasuryTab(tab: SettingsTabValue): tab is (typeof TREASURY_SETTINGS_TABS)[number] {
  return TREASURY_SETTINGS_TABS.some((treasuryTab) => treasuryTab === tab);
}

const settingsPageContentSettingsPage = {
  container: cn("flex flex-col gap-5"),
  intro: cn("flex items-center gap-4"),
  description: cn("flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
  icon: cn("size-4"),
  panel: cn("flex flex-col gap-5"),
};

interface SettingsPageContentProps {
  /** The section the address asked for (`?tab=`); the sidebar submenu picks it. */
  tab: SettingsTabValue;
  churchName: string;
  churchSubtitle: string;
  /** `null` for each list the caller may not see (the API answered 403). */
  users: UserDto[] | null;
  invitations: InvitationDto[] | null;
  me: MeDto | null;
  roles: RoleDto[] | null;
  ministries: MinistryDto[] | null;
  siteKeys: SiteKeyDto[] | null;
  sites: SiteDto[] | null;
  editorialSettings: EditorialSettingsDto[] | null;
  treasury: TreasuryConfigData;
  notifications: NotificationSettings;
}

export function SettingsPageContent({
  tab,
  churchName,
  churchSubtitle,
  users,
  invitations,
  me,
  roles,
  ministries,
  siteKeys,
  sites,
  editorialSettings,
  treasury,
  notifications: initialNotifications,
}: SettingsPageContentProps) {
  const access = useAccess();
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [dialogUser, setDialogUser] = useState<UserDto | undefined>(undefined);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [siteKeyDialogOpen, setSiteKeyDialogOpen] = useState(false);
  const pendingInvitations = invitations?.filter((item) => item.status === "pending").length ?? 0;

  const enabledCurrencies = treasury.currencies?.enabled ?? [];
  const currencyOptions = enabledCurrencies.map((code) => ({ value: code, label: code }));

  return (
    <div className={settingsPageContentSettingsPage.container}>
      <div className={settingsPageContentSettingsPage.intro}>
        <span className={settingsPageContentSettingsPage.description}>{INTRO[tab]}</span>
        {tab === "users" && canAny(access, [PERMISSIONS.invitations.create]) ? (
          <BoardButton onClick={() => setInviteOpen(true)} variant="primary">
            <Plus aria-hidden="true" className={settingsPageContentSettingsPage.icon} />
            Invitar usuario
          </BoardButton>
        ) : null}
        {tab === "website" && canAny(access, [PERMISSIONS.siteKeys.create]) ? (
          <BoardButton onClick={() => setSiteKeyDialogOpen(true)} variant="primary">
            <Plus aria-hidden="true" className={settingsPageContentSettingsPage.icon} />
            Crear clave
          </BoardButton>
        ) : null}
        {tab === "notifications" ? (
          <BoardButton
            onClick={() => toast.success("Preferencias de notificaciones guardadas")}
            variant="primary"
          >
            <Check aria-hidden="true" className={settingsPageContentSettingsPage.icon} />
            Guardar cambios
          </BoardButton>
        ) : null}
      </div>

      {isTreasuryTab(tab) ? (
        <BoardTabs
          items={TREASURY_SETTINGS_TABS.filter((value) =>
            canAny(access, SETTINGS_TAB_PERMISSIONS[value]),
          ).map((value) => ({ value, label: TREASURY_TAB_LABELS[value] }))}
          label="Secciones de tesorería"
          // Each tab keeps its own address (`?tab=`), so links and the sidebar stay in step.
          onValueChange={(next) => router.push(`${getChurchRoutePath("settings")}?tab=${next}`)}
          value={tab}
        />
      ) : null}

      {tab === "users" && users ? (
        <>
          <UsersPanel
            onEdit={setDialogUser}
            pendingInvitations={pendingInvitations}
            roles={roles}
            users={users}
          />
          <InvitationsPanel invitations={invitations} roles={roles} />
        </>
      ) : null}

      {tab === "account" ? <AccountPanel me={me} /> : null}

      {tab === "church" ? (
        <ChurchIdentityCard initialName={churchName} initialSubtitle={churchSubtitle} />
      ) : null}

      {tab === "legal" && treasury.legal ? <TreasuryLegalCard legal={treasury.legal} /> : null}

      {tab === "accounts" && treasury.accounts && treasury.banks ? (
        <TreasuryAccountsPanel
          accounts={treasury.accounts}
          banks={treasury.banks}
          currencies={enabledCurrencies}
        />
      ) : null}

      {tab === "currencies" && treasury.currencies ? (
        <TreasuryCurrenciesCard currencies={treasury.currencies} />
      ) : null}

      {tab === "categories" && treasury.categories ? (
        <TreasuryCategoriesPanel categories={treasury.categories} />
      ) : null}

      {tab === "funds" && treasury.funds ? <TreasuryFundsCard funds={treasury.funds} /> : null}

      {tab === "treasury" && treasury.settings ? (
        <div className={settingsPageContentSettingsPage.panel}>
          <TreasurySettingsCard settings={treasury.settings} />
          {treasury.periods ? (
            <TreasuryPeriodsPanel
              list={treasury.periods}
              startDate={treasury.settings.startDate}
              today={treasury.today}
            />
          ) : null}
        </div>
      ) : null}

      {tab === "roles" && roles ? <RolesPanel roles={roles} /> : null}

      {tab === "website" ? (
        <div className={settingsPageContentSettingsPage.panel}>
          <SiteKeysCard siteKeys={siteKeys} />
        </div>
      ) : null}

      {tab === "editorial" ? (
        <EditorialSettingsPanel roles={roles} settings={editorialSettings} users={users} />
      ) : null}

      {tab === "notifications" ? (
        <NotificationsPanel
          currencyOptions={currencyOptions}
          onChange={setNotifications}
          value={notifications}
        />
      ) : null}

      <UserDialog
        ministries={ministries}
        onOpenChange={(open) => !open && setDialogUser(undefined)}
        roles={roles}
        user={dialogUser}
      />
      <CreateSiteKeyDialog
        onFinished={() => router.refresh()}
        onOpenChange={setSiteKeyDialogOpen}
        open={siteKeyDialogOpen}
      />
      <InviteDialog
        ministries={ministries}
        roles={roles}
        onInvited={(email) => {
          toast.success(`Invitación enviada a ${email}`);
          setInviteOpen(false);
          router.refresh();
        }}
        onOpenChange={setInviteOpen}
        open={inviteOpen}
      />
    </div>
  );
}

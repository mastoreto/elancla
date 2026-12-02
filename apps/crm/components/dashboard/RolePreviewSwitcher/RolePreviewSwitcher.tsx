"use client";

import { Eye } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { RolePreview } from "@/lib/authz/getAccess";
import { ROLE_PREVIEW_COOKIE } from "@/lib/authz/rolePreview";
import { cn } from "@/lib/utils";

/** Radio value of the admin's own view. */
const OWN_VIEW = "";

const rolePreviewSwitcherDashboardPage = {
  trigger: cn(
    "inline-flex h-10 min-w-0 items-center gap-2 rounded-full px-3.5 text-sm font-bold md:h-[42px]",
    "bg-card text-foreground shadow-[inset_0_0_0_1px_rgba(42,21,26,0.16)] outline-none",
    "transition hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-ring",
  ),
  triggerActive: cn("bg-primary text-primary-foreground shadow-none"),
  icon: cn("size-[17px] shrink-0"),
  label: cn("truncate"),
};

/** A session cookie: closing the browser ends the preview. */
function previewRole(roleId: string): void {
  const expiry = roleId === OWN_VIEW ? "; max-age=0" : "";
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not in every browser.
  document.cookie = `${ROLE_PREVIEW_COOKIE}=${roleId}; path=/; samesite=lax${expiry}`;
  // Full reload so the server renders again and no client state of the other view survives.
  window.location.reload();
}

export function RolePreviewSwitcher({ preview }: { preview: RolePreview }) {
  const { active, roles } = preview;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          rolePreviewSwitcherDashboardPage.trigger,
          active && rolePreviewSwitcherDashboardPage.triggerActive,
        )}
      >
        <Eye aria-hidden="true" className={rolePreviewSwitcherDashboardPage.icon} />
        <span className={rolePreviewSwitcherDashboardPage.label}>
          {active ? `Viendo como ${active.name}` : "Ver como"}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Vista previa por rol</DropdownMenuLabel>
        <DropdownMenuRadioGroup onValueChange={previewRole} value={active?.id ?? OWN_VIEW}>
          <DropdownMenuRadioItem value={OWN_VIEW}>Mi vista (administrador)</DropdownMenuRadioItem>
          {roles.map((role) => (
            <DropdownMenuRadioItem key={role.id} value={role.id}>
              {role.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

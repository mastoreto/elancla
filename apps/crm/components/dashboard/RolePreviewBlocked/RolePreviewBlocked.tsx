import { cn } from "@/lib/utils";

const rolePreviewBlockedDashboardPage = {
  container: cn("rounded-[22px] bg-card p-8 text-center"),
  title: cn("font-display text-xl font-semibold"),
  text: cn("mt-2 text-sm text-muted-foreground"),
};

export function RolePreviewBlocked() {
  return (
    <div className={rolePreviewBlockedDashboardPage.container} role="status">
      <p className={rolePreviewBlockedDashboardPage.title}>Este rol no ve esta sección</p>
      <p className={rolePreviewBlockedDashboardPage.text}>
        Elegí otra sección del menú o volvé a tu vista desde el selector de arriba.
      </p>
    </div>
  );
}

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import {
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  Breadcrumb as BreadcrumbNav,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { cn } from "@/lib/utils";
import type { Breadcrumb } from "./utils/build-breadcrumbs";

const dashboardRouteTitleDashboardPage = {
  // On phones the title takes its own row under the header actions so it does not truncate.
  container: cn(
    "order-last flex min-w-0 basis-full items-center gap-3",
    "sm:order-none sm:flex-1 sm:basis-auto",
  ),
  back: cn(
    "inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-foreground",
    "shadow-[inset_0_0_0_1px_rgba(42,21,26,0.16)] transition hover:-translate-y-px",
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
  ),
  backIcon: cn("size-[18px]"),
  text: cn("flex min-w-0 flex-col gap-0.5"),
  trail: cn("gap-1 text-[12.5px] font-semibold text-[var(--tinta-apagada)] sm:gap-1.5"),
  link: cn("truncate"),
  current: cn("truncate font-semibold text-[var(--tinta-suave)]"),
  title: cn("min-w-0 truncate font-display text-2xl font-semibold tracking-tight md:text-[28px]"),
};

interface DashboardRouteTitleProps {
  /** From the section down to the current page; one crumb means a section page. */
  crumbs: readonly Breadcrumb[];
}

/** Title of the current page; below a section it adds the trail and a back link to the parent. */
export function DashboardRouteTitle({ crumbs }: DashboardRouteTitleProps) {
  const current = crumbs.at(-1);
  const parent = crumbs.at(-2);
  return (
    <div className={dashboardRouteTitleDashboardPage.container}>
      {parent ? (
        <Link
          aria-label={`Volver a ${parent.label}`}
          className={dashboardRouteTitleDashboardPage.back}
          data-testid="route-back"
          href={parent.href}
        >
          <ArrowLeft aria-hidden="true" className={dashboardRouteTitleDashboardPage.backIcon} />
        </Link>
      ) : null}
      <div className={dashboardRouteTitleDashboardPage.text}>
        {parent ? (
          <BreadcrumbNav aria-label="Ruta" data-testid="route-breadcrumbs">
            <BreadcrumbList className={dashboardRouteTitleDashboardPage.trail}>
              {crumbs.map((crumb, index) => (
                <Fragment key={crumb.href}>
                  {index > 0 ? <BreadcrumbSeparator /> : null}
                  <BreadcrumbItem>
                    {crumb === current ? (
                      <BreadcrumbPage className={dashboardRouteTitleDashboardPage.current}>
                        {crumb.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink
                        asChild={true}
                        className={dashboardRouteTitleDashboardPage.link}
                      >
                        <Link href={crumb.href}>{crumb.label}</Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </Fragment>
              ))}
            </BreadcrumbList>
          </BreadcrumbNav>
        ) : null}
        <p className={dashboardRouteTitleDashboardPage.title}>{current?.label}</p>
      </div>
    </div>
  );
}

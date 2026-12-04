import { PERMISSIONS } from "@ancla/contracts";
import { notFound } from "next/navigation";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
import { NewAnnouncementForm } from "./components/new-announcement-form";

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function NewAnnouncementPage() {
  const access = await getAccess();
  if (!access || !can(access, PERMISSIONS.announcements.create)) notFound();
  return <NewAnnouncementForm />;
}

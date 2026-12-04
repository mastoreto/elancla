import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { loadAnnouncementSite } from "../lib/loadAnnouncementSite";
import { AnnouncementForm } from "./components/announcement-form";
import { loadAnnouncementStatus } from "./lib/loadAnnouncementStatus";

interface EditAnnouncementProps {
  params: Promise<{ id: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function EditAnnouncementPage({ params }: EditAnnouncementProps) {
  const { id } = await params;
  const api = await createServerApiClient();
  const [status, site] = await Promise.all([
    loadAnnouncementStatus(api, id),
    loadAnnouncementSite(api),
  ]);
  return <AnnouncementForm announcementId={id} site={site} status={status} />;
}

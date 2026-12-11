import { redirect } from "next/navigation";
import { getChurchRoutePath } from "@/lib/church";

interface DevotionalRedirectPageProps {
  params: Promise<{ id: string }>;
}

/**
 * The editor used to live here: old links (notification emails, bookmarks) keep working by going
 * to the editor of "Contenido del día".
 */
/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function DevotionalRedirectPage({ params }: DevotionalRedirectPageProps) {
  const { id } = await params;
  redirect(getChurchRoutePath("challenges", "content", id));
}

import { PERMISSIONS } from "@ancla/contracts";
import { notFound } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
// ponytail: shared with the people, pages, blog, sermons, podcasts and newsletter screens; it moves to `lib` if another needs it.
import { loadSiteLocales } from "../../website/people/lib/loadSiteLocales";
import { IssueForm } from "../issue-editor/components/issue-form";
import { loadLivePosts } from "../issue-editor/lib/loadLivePosts";

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function NewNewsletterIssuePage() {
  const access = await getAccess();
  if (!access || !can(access, PERMISSIONS.newsletter.create)) notFound();

  const api = await createServerApiClient();
  const [site, livePosts] = await Promise.all([loadSiteLocales(api), loadLivePosts(api)]);
  return <IssueForm issue={null} livePosts={livePosts} site={site} />;
}

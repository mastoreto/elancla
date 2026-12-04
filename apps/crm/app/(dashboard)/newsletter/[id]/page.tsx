import { PERMISSIONS } from "@ancla/contracts";
import { notFound } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerNewsletterApiClient } from "@/lib/api/createServerNewsletterApiClient";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
// ponytail: shared with the people, pages, blog, sermons, podcasts and newsletter screens; it moves to `lib` if another needs it.
import { loadSiteLocales } from "../../website/people/lib/loadSiteLocales";
import { IssueForm } from "../issue-editor/components/issue-form";
import { loadLivePosts } from "../issue-editor/lib/loadLivePosts";
import { loadNewsletterIssue } from "../issue-editor/lib/loadNewsletterIssue";

interface EditNewsletterIssueProps {
  params: Promise<{ id: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function EditNewsletterIssuePage({ params }: EditNewsletterIssueProps) {
  const { id } = await params;
  const access = await getAccess();
  if (!access || !can(access, PERMISSIONS.newsletter.view)) notFound();

  const api = await createServerApiClient();
  const newsletter = await createServerNewsletterApiClient();
  const [issue, site, livePosts] = await Promise.all([
    loadNewsletterIssue(newsletter, id),
    loadSiteLocales(api),
    loadLivePosts(api),
  ]);
  // The version in the key resets the form after every save or send.
  return <IssueForm issue={issue} key={issue.version} livePosts={livePosts} site={site} />;
}

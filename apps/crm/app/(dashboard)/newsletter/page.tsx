import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerNewsletterApiClient } from "@/lib/api/createServerNewsletterApiClient";
// ponytail: shared with the people, pages, blog, sermons and podcasts screens; it moves to `lib` if a seventh needs it.
import { loadSiteLocales } from "../website/people/lib/loadSiteLocales";
import { NewsletterListPageContent } from "./components/newsletter-list-page-content";
import { loadNewsletterIssues } from "./lib/loadNewsletterIssues";
import { loadNewsletterSubscribers } from "./lib/loadNewsletterSubscribers";

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function NewsletterPage() {
  const newsletter = await createServerNewsletterApiClient();
  const api = await createServerApiClient();
  // ponytail: the whole list loads here (a church's list is < 100); filtering and paging are client-side, like podcasts.
  const [issues, subscribers, site] = await Promise.all([
    loadNewsletterIssues(newsletter),
    loadNewsletterSubscribers(newsletter),
    loadSiteLocales(api),
  ]);

  return (
    <NewsletterListPageContent
      counts={subscribers.counts}
      defaultLocale={site.defaultLocale}
      issues={issues}
      subscribers={subscribers.items}
    />
  );
}

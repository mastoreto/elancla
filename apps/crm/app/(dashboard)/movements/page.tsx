import { MovementsPageContent } from "./components/MovementsPageContent";
import { loadMovementsPage } from "./lib/loadMovementsPage";
import type { SearchParams } from "./utils";

interface MovementsPageProps {
  searchParams: Promise<SearchParams>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function MovementsPage({ searchParams }: MovementsPageProps) {
  const data = await loadMovementsPage(await searchParams);
  return <MovementsPageContent data={data} />;
}

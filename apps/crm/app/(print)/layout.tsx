import { redirect } from "next/navigation";
import { getAccess } from "@/lib/authz/getAccess";
import "@/styles/treasuryPrint.css";

/**
 * The printable documents live outside the dashboard shell: the browser prints the page, and the
 * shell's fixed-height scroll area would cut a document that runs over several sheets. The proxy
 * and the API both check the permission; this only turns a missing session into the login.
 */
export default async function PrintLayout({ children }: { children: React.ReactNode }) {
  const access = await getAccess();
  if (!access) redirect("/");
  return children;
}

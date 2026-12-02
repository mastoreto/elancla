import type { PlatformLinkDto } from "@ancla/contracts";
import type { ServerSermonsApiClient } from "@/lib/api/createServerSermonsApiClient";

/**
 * What the video platform says about the sermon. There is no endpoint for one sermon: it comes
 * from the list, which carries the platform data of every row. Without it the card says so.
 */
export async function loadSermonPlatform(
  sermons: ServerSermonsApiClient,
  id: string,
): Promise<PlatformLinkDto | null> {
  const response = await sermons.content.sermons.$get();
  if (!response.ok) return null;
  const { items } = await response.json();
  return items.find((item) => item.id === id)?.platform ?? null;
}

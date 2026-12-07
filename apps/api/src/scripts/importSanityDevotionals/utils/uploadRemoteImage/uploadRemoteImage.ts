import type { AuthenticatedContext } from "../../../../core/context";
import {
  finalizeUpload,
  requestUpload,
} from "../../../../modules/media/useCases";

/** Sanity serves any image as JPEG and resized on request: always an accepted `contentImage`. */
const SANITY_IMAGE_PARAMS = { fm: "jpg", w: "2400", q: "85" } as const;

/** The download address: Sanity's CDN gets the JPEG parameters, keeping any it already has. */
export function sanityDownloadUrl(url: string): string {
  const parsed = new URL(url);
  if (parsed.hostname !== "cdn.sanity.io") return url;
  for (const [name, value] of Object.entries(SANITY_IMAGE_PARAMS)) {
    parsed.searchParams.set(name, value);
  }
  return parsed.toString();
}

export type ImageUploader = (url: string, fileName: string) => Promise<string>;

/**
 * Downloads a remote image and stores it as a finished content image of the organization (the
 * same path as the CRM's uploads: pending row, signed PUT, verification and variants). Returns its
 * media id.
 */
export function createImageUploader(
  ctx: AuthenticatedContext,
  fetchImplementation: typeof globalThis.fetch = globalThis.fetch,
): ImageUploader {
  return async (url, fileName) => {
    const download = await fetchImplementation(sanityDownloadUrl(url));
    if (!download.ok)
      throw new Error(`Could not download ${url} (${download.status})`);
    const bytes = new Uint8Array(await download.arrayBuffer());
    const ticket = await requestUpload({
      ctx,
      body: {
        purpose: "contentImage",
        fileName: `${fileName}.jpg`,
        contentType: "image/jpeg",
        size: bytes.byteLength,
      },
    });
    const put = await fetchImplementation(ticket.uploadUrl, {
      method: "PUT",
      headers: ticket.headers,
      body: bytes,
    });
    if (!put.ok) throw new Error(`Could not store ${url} (${put.status})`);
    return (await finalizeUpload(ctx, ticket.id)).id;
  };
}

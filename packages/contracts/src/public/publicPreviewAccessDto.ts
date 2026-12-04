import { z } from "zod";

export const MAINTENANCE_PREVIEW_KEY_MIN_LENGTH = 8;
export const MAINTENANCE_PREVIEW_KEY_MAX_LENGTH = 100;
const PREVIEW_TOKEN_PATTERN = /^[0-9a-f]{64}$/;

/** The key someone typed on the maintenance screen. */
export const previewAccessBody = z.strictObject({
  key: z.string().min(1).max(MAINTENANCE_PREVIEW_KEY_MAX_LENGTH),
});
export type PreviewAccessBody = z.infer<typeof previewAccessBody>;

/** What the web keeps in a cookie; it stops working as soon as the key changes. */
export const previewAccessDto = z.strictObject({
  token: z.string().regex(PREVIEW_TOKEN_PATTERN),
});
export type PreviewAccessDto = z.infer<typeof previewAccessDto>;

export const previewTokenBody = previewAccessDto;
export type PreviewTokenBody = PreviewAccessDto;

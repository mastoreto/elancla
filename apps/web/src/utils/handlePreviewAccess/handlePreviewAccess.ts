import type { PreviewGrant } from '@ancla/content';
import {
  PREVIEW_STATE_PARAM,
  type PreviewState,
} from 'src/utils/maintenancePreview';

export type GrantPreview = (
  key: string,
  visitorIp: string
) => Promise<PreviewGrant>;

interface PreviewAccessRequest {
  request: Request;
  /** The address of the visitor as the server sees it: the API limits tries by it. */
  clientAddress: string;
}

export interface PreviewAccessResult {
  /** Where to send the visitor back (with the reason when the key was not accepted). */
  location: string;
  /** Present when the key was right: the web keeps it in the preview cookie. */
  token?: string;
}

const KEY_MAX_LENGTH = 100;
const FALLBACK_PATH = '/';

const REASONS: Record<
  Exclude<PreviewGrant, { ok: true }>['reason'],
  PreviewState
> = {
  wrongKey: 'clave-incorrecta',
  rateLimited: 'limite',
  failed: 'error',
};

/** Only a path of this site: anything else (`//host`, `https://…`) would be an open redirect. */
function safeReturnPath(value: FormDataEntryValue | null): string {
  if (typeof value !== 'string') return FALLBACK_PATH;
  const isLocalPath = value.startsWith('/') && !value.startsWith('//');
  return isLocalPath && !/[\\\s?#]/.test(value) ? value : FALLBACK_PATH;
}

/**
 * `POST /api/preview`: the key form of the maintenance screen. A right key comes back with the
 * token for the cookie; otherwise the visitor goes back to the same page with the reason.
 */
export async function handlePreviewAccess(
  { request, clientAddress }: PreviewAccessRequest,
  grant: GrantPreview
): Promise<PreviewAccessResult> {
  const form = await request.formData().catch(() => null);
  const returnPath = safeReturnPath(form?.get('return') ?? null);
  const key = form?.get('key');
  if (typeof key !== 'string' || key === '' || key.length > KEY_MAX_LENGTH) {
    return {
      location: `${returnPath}?${PREVIEW_STATE_PARAM}=clave-incorrecta`,
    };
  }
  const outcome = await grant(key, clientAddress);
  if (outcome.ok) return { location: returnPath, token: outcome.token };
  return {
    location: `${returnPath}?${PREVIEW_STATE_PARAM}=${REASONS[outcome.reason]}`,
  };
}

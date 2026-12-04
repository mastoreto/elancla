import {
  type AuditSource,
  auditSourceFromHeaders,
} from "../../../../core/audit";

/**
 * Who did it, for what a visitor does from the public site. The audit trail cannot be edited, so
 * the address and the browser of a subscriber must not go into it (Ley 18.331: it could never be
 * erased): only the request id is kept to trace the call.
 */
export function anonymousAuditSource(
  headers: Headers,
  organizationId: string,
): AuditSource {
  return {
    ...auditSourceFromHeaders(headers, organizationId, null),
    ip: null,
    userAgent: null,
  };
}

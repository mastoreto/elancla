/** security.md section 4 translated to constants: the minimum every app must send. */
export const ONE_YEAR_IN_SECONDS = 31_536_000;

export const REQUIRED_HEADERS = {
  nosniff: { name: "X-Content-Type-Options", value: "nosniff" },
  referrerPolicy: {
    name: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  openerPolicy: { name: "Cross-Origin-Opener-Policy", value: "same-origin" },
} as const;

export const HSTS_HEADER = "Strict-Transport-Security";
export const CSP_HEADER = "Content-Security-Policy";
export const PERMISSIONS_POLICY_HEADER = "Permissions-Policy";
export const ROBOTS_HEADER = "X-Robots-Tag";

/** Features that must be denied on every page of both apps. */
export const DENIED_FEATURES = ["camera", "microphone", "payment"] as const;

export const CRM_FRAME_ANCESTORS = "frame-ancestors 'none'";
export const WEB_FRAME_ANCESTORS = "frame-ancestors 'self'";

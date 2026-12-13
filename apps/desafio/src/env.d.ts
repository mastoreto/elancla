/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** OAuth web client ID for "Continue with Google"; public by design. Absent = no button. */
  readonly PUBLIC_GOOGLE_WEB_CLIENT_ID?: string;
}

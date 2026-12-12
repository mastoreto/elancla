/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** OAuth web client ID for "Continue with Google"; public by design. Absent = no button. */
  readonly PUBLIC_GOOGLE_WEB_CLIENT_ID?: string;
  /** YouVersion Platform App Key (a public identifier). Absent = the passage text is not shown. */
  readonly PUBLIC_YOUVERSION_APP_KEY?: string;
  /** YouVersion Bible id (e.g. RVR1960) the passages are shown in. */
  readonly PUBLIC_YOUVERSION_BIBLE_ID?: string;
}

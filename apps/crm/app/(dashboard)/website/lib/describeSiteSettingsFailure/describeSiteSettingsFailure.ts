import { describeApiFailure } from "@/lib/api/describeApiFailure";

const STALE_VERSION_MESSAGE = "Alguien cambió la configuración, recargá la página.";
const PRIVACY_POLICY_REQUIRED_MESSAGE =
  "Para activar el newsletter primero publica la página de política de privacidad (/privacidad).";

async function readProblemCode(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "code" in body) {
      return typeof body.code === "string" ? body.code : null;
    }
  } catch {
    // A failure without a JSON body falls back to the generic status message.
  }
  return null;
}

/** Spanish message for a failed settings save; the problem `code` tells the 409s apart. */
export async function describeSiteSettingsFailure(response: Response): Promise<string> {
  const code = await readProblemCode(response);
  if (code === "privacy_policy_required") return PRIVACY_POLICY_REQUIRED_MESSAGE;
  return describeApiFailure(response.status, STALE_VERSION_MESSAGE);
}

import { getApiEnv } from "../../../../core/env";
import { PushUnavailableError } from "../../domain";

/** The VAPID public key browsers subscribe with (D-64). */
export function getPushPublicKey(): { publicKey: string } {
  const { VAPID_PUBLIC_KEY } = getApiEnv();
  if (!VAPID_PUBLIC_KEY) throw new PushUnavailableError();
  return { publicKey: VAPID_PUBLIC_KEY };
}

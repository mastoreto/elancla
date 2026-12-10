import type { SavePushSubscriptionBody } from "@ancla/contracts";
import { savePushSubscriptionRow } from "../../data";

export function savePushSubscription(
  participantId: string,
  body: SavePushSubscriptionBody,
): Promise<void> {
  return savePushSubscriptionRow(participantId, body);
}

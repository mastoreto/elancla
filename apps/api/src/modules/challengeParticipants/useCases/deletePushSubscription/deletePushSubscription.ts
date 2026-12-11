import { deletePushSubscriptionRow } from "../../data";

export function deletePushSubscription(
  participantId: string,
  endpoint: string,
): Promise<void> {
  return deletePushSubscriptionRow(participantId, endpoint);
}

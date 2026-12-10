import { z } from "zod";
import {
  PUSH_ENDPOINT_MAX_LENGTH,
  PUSH_KEY_MAX_LENGTH,
  TIMEZONE_MAX_LENGTH,
} from "./challengeConstants";
import { reminderHour } from "./challengeEditionDto";

const endpoint = z.url({ protocol: /^https$/ }).max(PUSH_ENDPOINT_MAX_LENGTH);

const timezone = z
  .string()
  .max(TIMEZONE_MAX_LENGTH)
  .refine(isKnownTimezone, { message: "Unknown time zone" });

function isKnownTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** `PUT participants/push-subscription`: the browser's Web Push subscription (D-64). */
export const savePushSubscriptionBody = z.strictObject({
  endpoint,
  keys: z.strictObject({
    p256dh: z.string().min(1).max(PUSH_KEY_MAX_LENGTH),
    auth: z.string().min(1).max(PUSH_KEY_MAX_LENGTH),
  }),
  reminderHour,
  timezone,
});
export type SavePushSubscriptionBody = z.infer<typeof savePushSubscriptionBody>;

/** `DELETE participants/push-subscription`. */
export const deletePushSubscriptionBody = z.strictObject({ endpoint });
export type DeletePushSubscriptionBody = z.infer<
  typeof deletePushSubscriptionBody
>;

/** `GET` of the public VAPID key the browser subscribes with. */
export const pushPublicKeyDto = z.strictObject({ publicKey: z.string() });
export type PushPublicKeyDto = z.infer<typeof pushPublicKeyDto>;

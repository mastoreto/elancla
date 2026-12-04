import { app } from "@ancla/api";
import { handle } from "hono/vercel";

// Hono API mounted under /api. More specific routes (app/api/auth/[...all]) take precedence.
const handler = handle(app);

// An issue is sent inside its request, one email every 550 ms (Resend allows 2 per second): the
// ceiling must cover the whole list. ponytail: move to a cron-drained queue past ~250 recipients.
export const maxDuration = 300;

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;

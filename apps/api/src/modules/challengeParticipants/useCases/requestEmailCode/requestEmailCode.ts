import type { RequestEmailCodeBody } from "@ancla/contracts";
import { db } from "@ancla/db";
import { renderChallengeCodeEmail } from "@ancla/emails";
import { withTransaction } from "../../../../core/db";
import { getMailer, type Mailer } from "../../../../core/mail";
import { findChallengeSiteUrl, findChurchIdentity } from "../../../public";
import {
  countActiveEmailCodes,
  createEmailCodeRow,
  type ParticipantRow,
} from "../../data";
import {
  EMAIL_CODE_MAX_ACTIVE,
  EMAIL_CODE_TTL_MINUTES,
  issueEmailCode,
} from "../../domain";
import { loadEditionDays } from "../loadEditionDays";

/**
 * Sends a sign-in code to an email (D-62). The caller always gets the same answer, whether the
 * email is known, unknown or already asked for too many codes: it never reveals who takes part.
 */
export async function requestEmailCode(input: {
  organizationId: string;
  participant: ParticipantRow;
  body: RequestEmailCodeBody;
  now: Date;
  mailer?: Mailer;
}): Promise<void> {
  const { organizationId, body, now } = input;
  const issued = await withTransaction(db, async (tx) => {
    const active = await countActiveEmailCodes(
      tx,
      organizationId,
      body.email,
      now,
    );
    if (active >= EMAIL_CODE_MAX_ACTIVE) return null;
    const code = issueEmailCode(body.email, now);
    await createEmailCodeRow(tx, {
      organizationId,
      email: body.email,
      displayName: body.displayName ?? null,
      codeHash: code.hash,
      expiresAt: code.expiresAt,
    });
    return code;
  });
  if (!issued) return;
  // After the commit: a failed email must not undo the code, and the person can ask again.
  await sendCode({ ...input, code: issued.code }).catch((error: unknown) => {
    console.error(
      JSON.stringify({
        level: "error",
        job: "challenge.emailCode",
        organizationId,
        message: error instanceof Error ? error.message : String(error),
      }),
    );
  });
}

async function sendCode(input: {
  organizationId: string;
  participant: ParticipantRow;
  body: RequestEmailCodeBody;
  now: Date;
  mailer?: Mailer;
  code: string;
}): Promise<void> {
  const [church, { edition }, siteUrl] = await Promise.all([
    findChurchIdentity(input.organizationId),
    loadEditionDays(input.organizationId, input.now),
    findChallengeSiteUrl(input.organizationId),
  ]);
  const email = await renderChallengeCodeEmail({
    locale: input.participant.locale,
    churchName: church?.name ?? "",
    challengeName: edition?.badgeName ?? edition?.title ?? "",
    siteUrl: siteUrl ?? "",
    recipientEmail: input.body.email,
    code: input.code,
    expiresInMinutes: EMAIL_CODE_TTL_MINUTES,
  });
  await (input.mailer ?? getMailer()).send({ to: input.body.email, ...email });
}

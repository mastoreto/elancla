import {
  AUDIT_ACTIONS,
  CHURCH_CREATE_DAILY_LIMIT,
  type ChurchMeDto,
  type CreateChurchBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import { TooManyRequestsError } from "../../../../core/errors";
import {
  type ChurchRow,
  countChurchesCreatedSince,
  createChurchRow,
  deleteChurchAdminOutside,
  findAdminOf,
  findChurchByDedupeKey,
  type ParticipantRow,
  saveAdmin,
  setParticipantChurch,
} from "../../data";
import {
  AccountRequiredError,
  buildChurchDedupeKey,
  ChurchExistsError,
  generateChurchCode,
} from "../../domain";
import { getMyChurch } from "../getMyChurch";

const MS_PER_DAY = 86_400_000;
const CODE_ATTEMPTS = 5;

/**
 * Registers a church without approval but without duplicates (country, city and address
 * normalized). The creator joins it and becomes its administrator (a Challenge Admin keeps theirs).
 * Needs an account, so the administrator can be found again from another device.
 */
export async function createChurch(input: {
  organizationId: string;
  participant: ParticipantRow;
  body: CreateChurchBody;
  source: AuditSource;
  now: Date;
}): Promise<ChurchMeDto> {
  const { organizationId, participant, body, now } = input;
  if (!participant.emailVerifiedAt) throw new AccountRequiredError();
  const dedupeKey = buildChurchDedupeKey(body);
  const duplicate = await findChurchByDedupeKey(db, organizationId, dedupeKey);
  if (duplicate) throw new ChurchExistsError(duplicate);
  const recent = await countChurchesCreatedSince(
    db,
    participant.id,
    new Date(now.getTime() - MS_PER_DAY),
  );
  if (recent >= CHURCH_CREATE_DAILY_LIMIT) throw new TooManyRequestsError();

  await withTransaction(db, async (tx) => {
    const church = await insertWithFreeCode(tx, {
      organizationId,
      ...body,
      dedupeKey,
      createdByParticipantId: participant.id,
    });
    await setParticipantChurch(tx, participant.id, church.id, now);
    await deleteChurchAdminOutside(tx, participant.id, church.id);
    const admin = await findAdminOf(tx, participant.id);
    if (admin?.role !== "CHALLENGE") {
      await saveAdmin(tx, {
        organizationId,
        participantId: participant.id,
        role: "CHURCH",
        churchId: church.id,
      });
    }
    await writeAudit(tx, input.source, {
      action: AUDIT_ACTIONS.challengeChurch.created,
      entity: { type: "challengeChurch", id: church.id },
    });
  });
  return getMyChurch(participant.id);
}

async function insertWithFreeCode(
  tx: Parameters<typeof createChurchRow>[0],
  data: Omit<Parameters<typeof createChurchRow>[1], "code">,
): Promise<ChurchRow> {
  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
    const created = await createChurchRow(tx, {
      ...data,
      code: generateChurchCode(),
    });
    if (created) return created;
  }
  // A duplicate of the address was created in between, or the codes are exhausted: tell the caller.
  throw new TooManyRequestsError();
}

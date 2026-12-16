import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type {
  DownloadLinkDto,
  MovementDetailDto,
  UploadTicketDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditRowsOf } from "../../../test/support/auditRows";
import { readMediaFixture } from "../../../test/support/media";
import {
  createMovementWorld,
  type MovementWorld,
} from "../../../test/support/movementWorld";
import { createTreasuryKit } from "../../../test/support/treasuryKit";
import { getStorage } from "../../core/storage";
import { originalKey } from "../media/domain";

const kit = createTreasuryKit();
let world: MovementWorld;
let organizationId = "";
const uploadedIds: string[] = [];

beforeAll(async () => {
  world = await createMovementWorld(kit);
  organizationId = await kit.organizationId();
});

afterAll(async () => {
  // Movements (and so their attachments) go first: a file backing one cannot be removed.
  await kit.cleanup();
  for (const id of uploadedIds) {
    await getStorage("private").delete(originalKey(organizationId, id));
  }
  await db.mediaFile.deleteMany({ where: { id: { in: uploadedIds } } });
});

/** Uploads the PDF fixture as a voucher and finalizes it, as the CRM does. */
async function uploadVoucher(cookie = world.treasurer): Promise<string> {
  const bytes = await readMediaFixture("document.pdf");
  const requested = await kit.call("POST", "/media/uploads", {
    cookie,
    body: {
      purpose: "voucherDocument",
      contentType: "application/pdf",
      size: bytes.byteLength,
      fileName: "factura.pdf",
    },
  });
  expect(requested.status).toBe(201);
  const ticket = (await requested.json()) as UploadTicketDto;
  uploadedIds.push(ticket.id);
  const put = await fetch(ticket.uploadUrl, {
    method: "PUT",
    headers: ticket.headers,
    body: bytes,
  });
  expect(put.status).toBe(200);
  const finalized = await kit.call(
    "POST",
    `/media/uploads/${ticket.id}/finalize`,
    {
      cookie,
    },
  );
  expect(finalized.status).toBe(200);
  return ticket.id;
}

const attach = (
  movementId: string,
  mediaFileId: string,
  cookie = world.treasurer,
) =>
  kit.call("POST", `/treasury/movements/${movementId}/attachments`, {
    cookie,
    body: { mediaFileId },
  });

describe("movement attachments", () => {
  test("a voucher is attached after the fact, listed and downloaded through a short audited link", async () => {
    const account = await world.newAccount();
    const expense = await world.registered(
      world.expenseBody(account.id, { budgetApproved: true }),
    );
    const mediaFileId = await uploadVoucher();

    const res = await attach(expense.id, mediaFileId);
    expect(res.status).toBe(201);
    const withFile = (await res.json()) as MovementDetailDto;
    expect(withFile.attachmentCount).toBe(1);
    expect(withFile.attachments[0]).toMatchObject({
      mediaFileId,
      fileName: "factura.pdf",
      contentType: "application/pdf",
    });
    expect(
      (await auditRowsOf({ entityId: expense.id })).map((row) => row.action),
    ).toContain("movement.attachment.added");

    const download = await kit.call(
      "GET",
      `/treasury/movements/${expense.id}/attachments/${withFile.attachments[0]?.id}/download`,
      { cookie: world.treasurer },
    );
    expect(download.status).toBe(200);
    const link = (await download.json()) as DownloadLinkDto;
    expect(new URL(link.url).pathname).toContain(
      originalKey(organizationId, mediaFileId),
    );
    expect(
      await auditRowsOf({
        entityId: mediaFileId,
        action: "media.download.issued",
      }),
    ).toHaveLength(1);
  });

  test("files uploaded beforehand are attached when the movement is registered", async () => {
    const account = await world.newAccount();
    const mediaFileId = await uploadVoucher();
    const expense = await world.registered(
      world.expenseBody(account.id, {
        budgetApproved: true,
        attachmentMediaFileIds: [mediaFileId],
      }),
    );
    expect(expense.attachments.map((file) => file.mediaFileId)).toEqual([
      mediaFileId,
    ]);
  });

  test("a file backs one movement, and only its uploader may attach it", async () => {
    const account = await world.newAccount();
    const first = await world.registered(world.incomeBody(account.id));
    const second = await world.registered(world.incomeBody(account.id));
    const mediaFileId = await uploadVoucher();
    expect((await attach(first.id, mediaFileId)).status).toBe(201);

    const reused = await attach(second.id, mediaFileId);
    expect(reused.status).toBe(400);
    expect(((await reused.json()) as { code: string }).code).toBe(
      "invalid_attachment",
    );

    const foreign = await uploadVoucher(world.admin);
    const stolen = await attach(second.id, foreign);
    expect(stolen.status).toBe(400);

    const missing = await attach(
      second.id,
      "01900000-0000-7000-8000-000000000000",
    );
    expect(missing.status).toBe(400);
  });

  test("a file that is still pending cannot be attached", async () => {
    const account = await world.newAccount();
    const income = await world.registered(world.incomeBody(account.id));
    const requested = await kit.call("POST", "/media/uploads", {
      cookie: world.treasurer,
      body: {
        purpose: "voucherDocument",
        contentType: "application/pdf",
        size: 100,
        fileName: "pendiente.pdf",
      },
    });
    const ticket = (await requested.json()) as UploadTicketDto;
    uploadedIds.push(ticket.id);
    expect((await attach(income.id, ticket.id)).status).toBe(400);
  });

  test("reading the movement is not enough to attach or to download without voucher access", async () => {
    const account = await world.newAccount();
    const income = await world.registered(world.incomeBody(account.id));
    const mediaFileId = await uploadVoucher();
    expect((await attach(income.id, mediaFileId, world.reader)).status).toBe(
      403,
    );

    expect((await attach(income.id, mediaFileId)).status).toBe(201);
    const withFile = await world.detail(income.id);
    const download = await kit.call(
      "GET",
      `/treasury/movements/${income.id}/attachments/${withFile.attachments[0]?.id}/download`,
      { cookie: world.reader },
    );
    // The media module's rule stands: the voucher permission governs the bytes.
    expect(download.status).toBe(403);
  });

  test("a voided movement takes no more files and an unknown attachment is a 404", async () => {
    const account = await world.newAccount();
    const income = await world.registered(world.incomeBody(account.id));
    await kit.call("POST", `/treasury/movements/${income.id}/void`, {
      cookie: world.treasurer,
      body: { version: income.version, reason: "Error de carga" },
    });
    const mediaFileId = await uploadVoucher();
    const res = await attach(income.id, mediaFileId);
    expect(res.status).toBe(409);

    const unknown = await kit.call(
      "GET",
      `/treasury/movements/${income.id}/attachments/01900000-0000-7000-8000-000000000000/download`,
      { cookie: world.treasurer },
    );
    expect(unknown.status).toBe(404);
  });

  test("a movement holds at most ten files", async () => {
    const account = await world.newAccount();
    const income = await world.registered(world.incomeBody(account.id));
    for (let index = 0; index < 10; index += 1) {
      expect((await attach(income.id, await uploadVoucher())).status).toBe(201);
    }
    const res = await attach(income.id, await uploadVoucher());
    expect(res.status).toBe(409);
    expect(((await res.json()) as { code: string }).code).toBe(
      "attachment_limit",
    );
  });
});

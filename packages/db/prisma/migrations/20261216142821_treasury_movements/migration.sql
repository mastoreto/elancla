-- CreateEnum
CREATE TYPE "MovementKind" AS ENUM ('INCOME', 'EXPENSE', 'ACCOUNT_TRANSFER', 'FUND_TRANSFER', 'OPENING_BALANCE');

-- CreateEnum
CREATE TYPE "MovementDirection" AS ENUM ('IN', 'OUT');

-- CreateEnum
CREATE TYPE "MovementStatus" AS ENUM ('POSTED', 'PENDING_APPROVAL', 'REJECTED', 'VOIDED');

-- CreateEnum
CREATE TYPE "MovementPaymentMethod" AS ENUM ('CASH', 'TRANSFER', 'CHEQUE', 'DEBIT_CARD', 'CREDIT_CARD', 'OTHER');

-- CreateEnum
CREATE TYPE "MovementDocumentType" AS ENUM ('INVOICE', 'TICKET', 'RECEIPT', 'CASH_VOUCHER', 'OTHER');

-- CreateEnum
CREATE TYPE "MovementDocumentStatus" AS ENUM ('PRESENTED', 'PENDING');

-- CreateEnum
CREATE TYPE "ApprovalDecision" AS ENUM ('APPROVE', 'REJECT');

-- CreateTable
CREATE TABLE "movements" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "kind" "MovementKind" NOT NULL,
    "direction" "MovementDirection" NOT NULL,
    "status" "MovementStatus" NOT NULL,
    "operationDate" DATE NOT NULL,
    "accountId" UUID NOT NULL,
    "fundId" UUID NOT NULL,
    "categoryId" UUID,
    "currency" CHAR(3) NOT NULL,
    "amount" DECIMAL(19,4) NOT NULL,
    "concept" TEXT NOT NULL,
    "description" TEXT,
    "counterpartyName" TEXT,
    "counterpartyTaxId" TEXT,
    "paymentMethod" "MovementPaymentMethod",
    "paymentReference" TEXT,
    "documentType" "MovementDocumentType",
    "documentNumber" TEXT,
    "documentStatus" "MovementDocumentStatus",
    "documentNote" TEXT,
    "billedToOrganization" BOOLEAN NOT NULL DEFAULT false,
    "signedByName" TEXT,
    "budgetApproved" BOOLEAN NOT NULL DEFAULT false,
    "designationNote" TEXT,
    "isConfidential" BOOLEAN NOT NULL DEFAULT false,
    "transferGroupId" UUID,
    "voidsMovementId" UUID,
    "voidedAt" TIMESTAMPTZ(3),
    "voidedById" UUID,
    "voidReason" TEXT,
    "createdById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movement_revisions" (
    "id" UUID NOT NULL,
    "movementId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "reason" TEXT NOT NULL,
    "editedById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movement_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movement_attachments" (
    "id" UUID NOT NULL,
    "movementId" UUID NOT NULL,
    "mediaFileId" UUID NOT NULL,
    "createdById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movement_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movement_approvals" (
    "id" UUID NOT NULL,
    "movementId" UUID NOT NULL,
    "userId" UUID,
    "decision" "ApprovalDecision" NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movement_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_keys" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "responseStatus" INTEGER,
    "responseBody" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "movements_voidsMovementId_key" ON "movements"("voidsMovementId");

-- CreateIndex
CREATE INDEX "movements_organizationId_operationDate_id_idx" ON "movements"("organizationId", "operationDate" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "movements_organizationId_accountId_operationDate_idx" ON "movements"("organizationId", "accountId", "operationDate");

-- CreateIndex
CREATE INDEX "movements_organizationId_fundId_operationDate_idx" ON "movements"("organizationId", "fundId", "operationDate");

-- CreateIndex
CREATE INDEX "movements_organizationId_status_idx" ON "movements"("organizationId", "status");

-- CreateIndex
CREATE INDEX "movements_transferGroupId_idx" ON "movements"("transferGroupId");

-- CreateIndex
CREATE UNIQUE INDEX "movements_organizationId_code_key" ON "movements"("organizationId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "movement_revisions_movementId_version_key" ON "movement_revisions"("movementId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "movement_attachments_mediaFileId_key" ON "movement_attachments"("mediaFileId");

-- CreateIndex
CREATE INDEX "movement_attachments_movementId_idx" ON "movement_attachments"("movementId");

-- CreateIndex
CREATE UNIQUE INDEX "movement_approvals_movementId_userId_key" ON "movement_approvals"("movementId", "userId");

-- CreateIndex
CREATE INDEX "idempotency_keys_expiresAt_idx" ON "idempotency_keys"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_keys_organizationId_userId_key_key" ON "idempotency_keys"("organizationId", "userId", "key");

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "treasury_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_fundId_fkey" FOREIGN KEY ("fundId") REFERENCES "funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "treasury_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_voidsMovementId_fkey" FOREIGN KEY ("voidsMovementId") REFERENCES "movements"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_voidedById_fkey" FOREIGN KEY ("voidedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movement_revisions" ADD CONSTRAINT "movement_revisions_movementId_fkey" FOREIGN KEY ("movementId") REFERENCES "movements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movement_revisions" ADD CONSTRAINT "movement_revisions_editedById_fkey" FOREIGN KEY ("editedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movement_attachments" ADD CONSTRAINT "movement_attachments_movementId_fkey" FOREIGN KEY ("movementId") REFERENCES "movements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movement_attachments" ADD CONSTRAINT "movement_attachments_mediaFileId_fkey" FOREIGN KEY ("mediaFileId") REFERENCES "media_files"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movement_attachments" ADD CONSTRAINT "movement_attachments_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movement_approvals" ADD CONSTRAINT "movement_approvals_movementId_fkey" FOREIGN KEY ("movementId") REFERENCES "movements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movement_approvals" ADD CONSTRAINT "movement_approvals_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The amount never carries a sign (the direction does) and an expense always names who was paid (D-69).
ALTER TABLE "movements" ADD CONSTRAINT "movements_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "movements" ADD CONSTRAINT "movements_expense_counterparty" CHECK ("kind" <> 'EXPENSE' OR length(btrim("counterpartyName")) > 0);

-- Opening balances move from the account column to ledger entries: one OPENING_BALANCE movement per
-- account with a non-zero balance, dated on the treasury start date, in the general fund.
DO $$
DECLARE
  account RECORD;
  next_number INTEGER;
  registration_year INTEGER := EXTRACT(YEAR FROM now())::INTEGER;
BEGIN
  FOR account IN
    SELECT a.*, f."id" AS general_fund_id,
           COALESCE(s."startDate", DATE '2024-01-01') AS start_date
    FROM "treasury_accounts" a
    JOIN "funds" f ON f."organizationId" = a."organizationId" AND f."kind" = 'GENERAL'
    LEFT JOIN "treasury_settings" s ON s."organizationId" = a."organizationId"
    WHERE a."openingBalance" <> 0
    ORDER BY a."createdAt", a."id"
  LOOP
    INSERT INTO "document_sequences" ("organizationId", "type", "year", "last")
    VALUES (account."organizationId", 'MOV', registration_year, 1)
    ON CONFLICT ("organizationId", "type", "year")
    DO UPDATE SET "last" = "document_sequences"."last" + 1
    RETURNING "last" INTO next_number;

    INSERT INTO "movements" (
      "id", "organizationId", "code", "kind", "direction", "status", "operationDate",
      "accountId", "fundId", "currency", "amount", "concept", "updatedAt"
    ) VALUES (
      gen_random_uuid(), account."organizationId",
      'MOV-' || registration_year || '-' || lpad(next_number::TEXT, 6, '0'),
      'OPENING_BALANCE',
      CASE WHEN account."openingBalance" > 0 THEN 'IN' ELSE 'OUT' END::"MovementDirection",
      'POSTED', account.start_date, account."id", account.general_fund_id, account."currency",
      abs(account."openingBalance"), 'Opening balance', now()
    );
  END LOOP;
END $$;

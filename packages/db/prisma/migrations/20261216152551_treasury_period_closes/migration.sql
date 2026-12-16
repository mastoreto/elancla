-- CreateTable
CREATE TABLE "period_closes" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "closedById" UUID,
    "closedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cashBalanceAtClose" JSONB NOT NULL,
    "pendingDepositNote" TEXT,
    "reopenedAt" TIMESTAMPTZ(3),

    CONSTRAINT "period_closes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "period_reopenings" (
    "id" UUID NOT NULL,
    "periodCloseId" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "reopenedById" UUID,
    "reopenedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "period_reopenings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fiscal_year_closes" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "assemblyDate" DATE NOT NULL,
    "minutesReference" TEXT NOT NULL,
    "recordedById" UUID,
    "recordedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fiscal_year_closes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "period_closes_organizationId_year_month_key" ON "period_closes"("organizationId", "year", "month");

-- CreateIndex
CREATE INDEX "period_reopenings_periodCloseId_idx" ON "period_reopenings"("periodCloseId");

-- CreateIndex
CREATE UNIQUE INDEX "fiscal_year_closes_organizationId_year_key" ON "fiscal_year_closes"("organizationId", "year");

-- AddForeignKey
ALTER TABLE "period_closes" ADD CONSTRAINT "period_closes_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "period_closes" ADD CONSTRAINT "period_closes_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "period_reopenings" ADD CONSTRAINT "period_reopenings_periodCloseId_fkey" FOREIGN KEY ("periodCloseId") REFERENCES "period_closes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "period_reopenings" ADD CONSTRAINT "period_reopenings_reopenedById_fkey" FOREIGN KEY ("reopenedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fiscal_year_closes" ADD CONSTRAINT "fiscal_year_closes_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fiscal_year_closes" ADD CONSTRAINT "fiscal_year_closes_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- A month is 1 to 12 (the API validates it; the database keeps the books honest).
ALTER TABLE "period_closes" ADD CONSTRAINT "period_closes_month_range" CHECK ("month" BETWEEN 1 AND 12);

-- Security baseline (D-21): RLS and the app_runtime policy for the new tables.
SELECT public.app_secure_tables();

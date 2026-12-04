-- AlterTable
ALTER TABLE "roles" ADD COLUMN "summaryWidgets" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Seeded roles that already exist keep a useful summary (the seed never updates them).
UPDATE "roles" SET "summaryWidgets" = ARRAY['treasury.balances', 'treasury.recentMovements', 'treasury.pendingApprovals', 'treasury.projectBudgets', 'treasury.notes']
WHERE "key" IN ('treasurer', 'board');

UPDATE "roles" SET "summaryWidgets" = ARRAY['treasury.balances', 'treasury.recentMovements', 'treasury.projectBudgets', 'treasury.notes']
WHERE "key" = 'auditor';

UPDATE "roles" SET "summaryWidgets" = ARRAY['treasury.recentMovements']
WHERE "key" = 'office';

UPDATE "roles" SET "summaryWidgets" = ARRAY['editorial.inbox', 'blog.stats', 'sermons.stats', 'podcasts.stats', 'events.upcoming']
WHERE "key" = 'content-editor';

-- Whoever could already see the pending calendar card keeps it.
UPDATE "roles" SET "summaryWidgets" = array_append("summaryWidgets", 'calendar.pending')
WHERE EXISTS (
  SELECT 1 FROM "role_permissions" p
  WHERE p."roleId" = "roles"."id" AND p."resource" = 'content.events' AND p."action" = 'view'
);

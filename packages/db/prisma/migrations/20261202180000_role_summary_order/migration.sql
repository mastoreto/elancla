-- AlterTable
ALTER TABLE "roles" ADD COLUMN "summaryOrder" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- The admin role used to show every card implicitly; now its cards are chosen like any other.
UPDATE "roles" SET "summaryWidgets" = ARRAY['treasury.balances', 'treasury.recentMovements', 'treasury.pendingApprovals', 'treasury.projectBudgets', 'treasury.notes', 'editorial.inbox', 'blog.stats', 'sermons.stats', 'podcasts.stats', 'events.upcoming', 'calendar.pending']
WHERE "key" = 'admin';

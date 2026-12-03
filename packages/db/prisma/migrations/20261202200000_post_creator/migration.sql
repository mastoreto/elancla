-- AlterTable
ALTER TABLE "posts" ADD COLUMN "createdById" UUID;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill: whoever wrote the first revision created the post.
UPDATE "posts" AS p SET "createdById" = (
  SELECT r."authorId" FROM "content_revisions" AS r
  WHERE r."contentType" = 'BLOG_POST' AND r."entityId" = p."id"
  ORDER BY r."number" LIMIT 1
);

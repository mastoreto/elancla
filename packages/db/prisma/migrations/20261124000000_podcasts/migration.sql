-- AlterEnum
ALTER TYPE "PersonContext" ADD VALUE 'PODCAST_HOST';

-- AlterEnum
ALTER TYPE "EditorialContentType" ADD VALUE 'PODCAST_EPISODE';

-- CreateTable
CREATE TABLE "podcast_shows" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "coverMediaId" UUID,
    "order" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "podcast_shows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "podcast_show_translations" (
    "id" UUID NOT NULL,
    "showId" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "podcast_show_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "podcast_show_hosts" (
    "showId" UUID NOT NULL,
    "personProfileId" UUID NOT NULL,

    CONSTRAINT "podcast_show_hosts_pkey" PRIMARY KEY ("showId","personProfileId")
);

-- CreateTable
CREATE TABLE "podcast_episodes" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "showId" UUID NOT NULL,
    "firstLiveAt" TIMESTAMPTZ(3),

    CONSTRAINT "podcast_episodes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "podcast_shows_organizationId_idx" ON "podcast_shows"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "podcast_show_translations_showId_locale_key" ON "podcast_show_translations"("showId", "locale");

-- CreateIndex
CREATE INDEX "podcast_episodes_organizationId_idx" ON "podcast_episodes"("organizationId");

-- CreateIndex
CREATE INDEX "podcast_episodes_showId_idx" ON "podcast_episodes"("showId");

-- AddForeignKey
ALTER TABLE "podcast_shows" ADD CONSTRAINT "podcast_shows_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "podcast_shows" ADD CONSTRAINT "podcast_shows_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "media_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "podcast_show_translations" ADD CONSTRAINT "podcast_show_translations_showId_fkey" FOREIGN KEY ("showId") REFERENCES "podcast_shows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "podcast_show_hosts" ADD CONSTRAINT "podcast_show_hosts_showId_fkey" FOREIGN KEY ("showId") REFERENCES "podcast_shows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "podcast_show_hosts" ADD CONSTRAINT "podcast_show_hosts_personProfileId_fkey" FOREIGN KEY ("personProfileId") REFERENCES "person_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "podcast_episodes" ADD CONSTRAINT "podcast_episodes_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "podcast_episodes" ADD CONSTRAINT "podcast_episodes_showId_fkey" FOREIGN KEY ("showId") REFERENCES "podcast_shows"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Security baseline (D-21): RLS and the app_runtime policy for the new tables.
SELECT public.app_secure_tables();

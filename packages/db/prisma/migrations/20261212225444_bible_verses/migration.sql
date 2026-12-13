-- CreateTable
CREATE TABLE "bible_verses" (
    "id" UUID NOT NULL,
    "version" TEXT NOT NULL,
    "book" TEXT NOT NULL,
    "chapter" INTEGER NOT NULL,
    "verse" INTEGER NOT NULL,
    "text" TEXT NOT NULL,

    CONSTRAINT "bible_verses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bible_verses_version_book_chapter_verse_key" ON "bible_verses"("version", "book", "chapter", "verse");

-- Security baseline (D-21): RLS and the app_runtime policy for the new table.
SELECT public.app_secure_tables();

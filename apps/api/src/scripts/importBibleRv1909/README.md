# RV1909 importer

Loads the Reina-Valera 1909 into `bible_verses` (plan 1.14). The challenge quizzes cite it, and
`passageText` (`src/modules/bible`) reads it back by OSIS passage.

```bash
bun run --filter @ancla/api import:bible                       # bundled dataset, from the repo root
bun run --filter @ancla/api import:bible -- --file other.json  # same shape, another file
bun run --filter @ancla/api import:bible -- --dry-run          # counts, writes nothing
```

It upserts by `(version, book, chapter, verse)` in batches of 1000, so running it again is safe.
The e2e seed (`seed:e2e`) calls `ensureBibleVerses`, which loads the bundled dataset into the test
database only when it is not complete yet.

## Source and license

- Translation: *La Santa Biblia, Reina-Valera (1909)*. The text is in the public domain.
- Taken from `formats/json/SpaRV.json` of <https://github.com/scrollmapper/bible_databases>
  (the repo is MIT; its `sources/es/SpaRV/README.md` declares this translation **Public Domain**).
  Title in the file: "SpaRV: La Santa Biblia Reina-Valera (1909)".
- Converted to `data/rv1909.json`: `{ "<OSIS book>": [ [verse 1 text, verse 2 text, ...], ... ] }`,
  one array per chapter. Books follow the canon order of `@ancla/contracts` (`BIBLE_BOOKS`), whitespace is
  normalized, and no wording was changed.

## Checks made on the dataset

- 66 books, 31 102 verse slots; every chapter count matches `BIBLE_BOOKS`, and every verse count
  matches `BIBLE_VERSE_COUNTS` except 3 John (14 here, 15 in the table).
- 18 verse numbers are empty in the source (Num 12:16, Job 38:39-41, Jonah 1:17, Acts 19:41,
  2 Cor 13:14...). The RV1909 folds them into the previous verse (or numbers them differently from
  the KJV). They are not stored, so `passageText` skips them.
- Spot checks (in the unit tests): John 3:16, Eph 2:8 and Gen 1:1 read as the 1909 text, with its
  spelling ("á", "crió"), not the 1960 revision.

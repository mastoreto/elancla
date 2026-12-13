import {
  BIBLE_VERSION_IDS,
  type BibleVersion,
  usfmChapter,
} from "../../bibleBooks/bibleVersions";
import {
  type BibleBlock,
  parseYouVersionChapter,
} from "../parseYouVersionChapter";

const YOUVERSION_API = "https://api.youversion.com/v1";
const NOT_FOUND = 404;

/** A chapter ready to draw: what the site's BFF answers to the site and the app. */
export interface BibleChapterDto {
  version: BibleVersion;
  book: string;
  chapter: number;
  /** "Mateo 11", as the version writes it. */
  reference: string;
  blocks: BibleBlock[];
  /** The publisher's notice, which must show with the text (license). */
  copyright: string;
}

interface FetchBibleChapterInput {
  appKey: string;
  version: BibleVersion;
  book: string;
  chapter: number;
  fetchImpl?: typeof fetch;
}

/**
 * A chapter from YouVersion Platform with its copyright, or `null` when it does not exist. The
 * text is licensed for display only: callers may cache the answer for as long as the API allows,
 * never store it.
 */
export async function fetchBibleChapter({
  appKey,
  version,
  book,
  chapter,
  fetchImpl = fetch,
}: FetchBibleChapterInput): Promise<BibleChapterDto | null> {
  const passage = usfmChapter(book, chapter);
  if (!passage) return null;
  const bibleId = BIBLE_VERSION_IDS[version];
  const get = (path: string) =>
    fetchImpl(`${YOUVERSION_API}${path}`, {
      headers: { "X-YVP-App-Key": appKey },
    });
  const [text, bible] = await Promise.all([
    get(`/bibles/${bibleId}/passages/${passage}?format=html`),
    get(`/bibles/${bibleId}`),
  ]);
  if (text.status === NOT_FOUND) return null;
  if (!text.ok || !bible.ok)
    throw new Error(
      `YouVersion answered ${text.ok ? bible.status : text.status}`,
    );
  const passageBody = (await text.json()) as {
    content: string;
    reference: string;
  };
  const bibleBody = (await bible.json()) as {
    copyright?: string | null;
    title?: string;
  };
  return {
    version,
    book,
    chapter,
    reference: passageBody.reference,
    blocks: parseYouVersionChapter(passageBody.content),
    copyright: [bibleBody.title, bibleBody.copyright]
      .filter(Boolean)
      .join(" · "),
  };
}

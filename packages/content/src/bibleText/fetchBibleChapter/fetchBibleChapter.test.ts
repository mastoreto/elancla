import { expect, test } from "bun:test";
import { fetchBibleChapter } from "./fetchBibleChapter";

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

test("asks YouVersion for the chapter and its copyright with the app key", async () => {
  const urls: string[] = [];
  const chapter = await fetchBibleChapter({
    appKey: "key",
    version: "NBLA",
    book: "Matt",
    chapter: 11,
    fetchImpl: (async (url: string, init: RequestInit) => {
      urls.push(url);
      expect((init.headers as Record<string, string>)["X-YVP-App-Key"]).toBe(
        "key",
      );
      return url.includes("/passages/")
        ? json({ reference: "Mateo 11", content: '<div class="p">Texto</div>' })
        : json({ title: "Nueva Biblia de las Américas", copyright: "Lockman" });
    }) as typeof fetch,
  });
  expect(urls).toEqual([
    "https://api.youversion.com/v1/bibles/103/passages/MAT.11?format=html",
    "https://api.youversion.com/v1/bibles/103",
  ]);
  expect(chapter?.reference).toBe("Mateo 11");
  expect(chapter?.copyright).toBe("Nueva Biblia de las Américas · Lockman");
});

test("a missing chapter is null", async () => {
  const chapter = await fetchBibleChapter({
    appKey: "key",
    version: "NVI",
    book: "Matt",
    chapter: 99,
    fetchImpl: (async () => json({}, 404)) as unknown as typeof fetch,
  });
  expect(chapter).toBeNull();
});

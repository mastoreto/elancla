import { describe, expect, test } from "bun:test";
import { fetchSanityDevotionals } from "./fetchSanityDevotionals";

describe("fetchSanityDevotionals", () => {
  test("queries the project and parses the answer", async () => {
    let asked = "";
    const result = await fetchSanityDevotionals({
      project: "abc",
      dataset: "production",
      fetch: (async (url: URL) => {
        asked = url.toString();
        return Response.json({
          result: [
            { _id: "d1", _createdAt: "2025-01-10T00:00:00Z", title: "Volver" },
          ],
        });
      }) as unknown as typeof fetch,
    });
    expect(asked).toStartWith("https://abc.api.sanity.io/");
    expect(asked).toContain("perspective=published");
    expect(result.map((doc) => doc._id)).toEqual(["d1"]);
  });

  test("fails loudly when Sanity does", async () => {
    await expect(
      fetchSanityDevotionals({
        project: "abc",
        dataset: "production",
        fetch: (async () =>
          new Response("no", { status: 500 })) as unknown as typeof fetch,
      }),
    ).rejects.toThrow("500");
  });
});

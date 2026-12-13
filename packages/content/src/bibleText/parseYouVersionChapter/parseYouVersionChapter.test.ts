import { expect, test } from "bun:test";
import { parseYouVersionChapter } from "./parseYouVersionChapter";

test("reads paragraphs, verse labels and the words of Jesus", () => {
  const blocks = parseYouVersionChapter(
    '<div><div class="p"><span class="yv-v" v="4"></span><span class="yv-vlbl">4</span>Jesús les respondió: <span class="wj">«Vayan &amp; cuenten</span></div></div>',
  );
  expect(blocks).toEqual([
    {
      kind: "paragraph",
      spans: [
        { text: "4", verse: 4 },
        { text: "Jesús les respondió: " },
        { text: "«Vayan & cuenten", jesus: true },
      ],
    },
  ]);
});

test("keeps psalm titles, poetry lines and the divine name", () => {
  const blocks = parseYouVersionChapter(
    '<div><div class="d">Salmo de David.</div><div class="q1"><span class="yv-v" v="1"></span><span class="yv-vlbl">1</span>El <span class="nd">Señor</span> es mi pastor</div><div class="q2">nada me falta</div></div>',
  );
  expect(blocks.map((block) => block.kind)).toEqual([
    "title",
    "poetry",
    "poetryIndent",
  ]);
  expect(blocks[1]?.spans[2]).toEqual({ text: "Señor", smallCaps: true });
});

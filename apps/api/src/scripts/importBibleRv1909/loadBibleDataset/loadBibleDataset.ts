import { z } from "zod";
import bundled from "../data/rv1909.json";
import type { BibleDataset } from "../types";

const bibleDataset = z.record(z.string(), z.array(z.array(z.string())));

/** The dataset bundled with the importer, or a JSON file of the same shape when a path is given. */
export async function loadBibleDataset(
  filePath?: string,
): Promise<BibleDataset> {
  if (filePath === undefined) return bibleDataset.parse(bundled);
  return bibleDataset.parse(JSON.parse(await Bun.file(filePath).text()));
}

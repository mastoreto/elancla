import type { SanityDevotional } from "../utils/fetchSanityDevotionals";

export type { SanityDevotional };

/** What one Sanity document becomes, for the report. */
export interface PlannedDevotional {
  sanityId: string;
  title: string;
  year: number;
  day: number;
  /** `published` goes live with its original date; `draft` stays a draft (unpublished or invalid). */
  state: "published" | "draft";
  author: string;
  /** The author is a new person profile (else an existing one). */
  newAuthor: boolean;
  passage: string | null;
  images: number;
  warnings: string[];
  /** Already imported in an earlier run: left untouched. */
  skipped: boolean;
}

export interface DevotionalImportReport {
  editionsCreated: number[];
  editionsReused: number[];
  devotionals: PlannedDevotional[];
}

export interface DevotionalImportOptions {
  organizationSlug: string;
  project: string;
  dataset: string;
  dryRun: boolean;
  /** Imports text only: no cover, no body figures and no author photos (no bucket needed). */
  skipImages?: boolean;
  /** Injectable for tests. */
  fetch?: typeof globalThis.fetch;
}

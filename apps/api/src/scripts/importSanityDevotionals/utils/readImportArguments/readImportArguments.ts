interface ImportArguments {
  org: string | undefined;
  project: string;
  dataset: string;
  dryRun: boolean;
  skipImages: boolean;
}

/** The legacy Sanity project of the challenge (read-only, D-61). */
export const DEFAULT_SANITY_PROJECT = "876cr2rq";
export const DEFAULT_SANITY_DATASET = "production";

function readValue(argv: readonly string[], flag: string): string | undefined {
  const position = argv.indexOf(flag);
  return position === -1 ? undefined : argv[position + 1];
}

/** Parses `--org <slug> [--project <id>] [--dataset <name>] [--dry-run] [--skip-images]`. */
export function readImportArguments(argv: readonly string[]): ImportArguments {
  return {
    org: readValue(argv, "--org"),
    project: readValue(argv, "--project") ?? DEFAULT_SANITY_PROJECT,
    dataset: readValue(argv, "--dataset") ?? DEFAULT_SANITY_DATASET,
    dryRun: argv.includes("--dry-run"),
    skipImages: argv.includes("--skip-images"),
  };
}

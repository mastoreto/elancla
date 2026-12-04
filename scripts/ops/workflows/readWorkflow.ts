import { resolve } from "node:path";

export interface WorkflowJob {
  if?: string;
  environment?: string;
  concurrency?: { group: string; "cancel-in-progress": boolean };
  steps: { name?: string; run?: string; uses?: string }[];
}

export interface Workflow {
  on: Record<
    string,
    { branches?: string[]; cron?: string }[] | { branches?: string[] } | null
  >;
  permissions?: Record<string, string>;
  jobs: Record<string, WorkflowJob>;
}

const WORKFLOWS_DIRECTORY = resolve(
  import.meta.dir,
  "../../../.github/workflows",
);

export async function readWorkflow(
  fileName: string,
): Promise<{ text: string; workflow: Workflow }> {
  const text = await Bun.file(resolve(WORKFLOWS_DIRECTORY, fileName)).text();
  return { text, workflow: Bun.YAML.parse(text) as Workflow };
}

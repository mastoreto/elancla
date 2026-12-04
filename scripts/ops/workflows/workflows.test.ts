import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { readWorkflow } from "./readWorkflow";

const REPO_ROOT = resolve(import.meta.dir, "../../..");

describe("migrate.yml", async () => {
  const { text, workflow } = await readWorkflow("migrate.yml");

  test("only triggers on pushes to develop and main, never on pull requests", () => {
    expect(Object.keys(workflow.on)).toEqual(["push"]);
    const push = workflow.on.push as { branches?: string[] };
    expect([...(push.branches ?? [])].sort()).toEqual(["develop", "main"]);
  });

  test("develop migrates staging and main migrates production, nothing else", () => {
    const environments = Object.values(workflow.jobs).map(
      (job) => job.environment,
    );
    expect([...environments].sort()).toEqual(["production", "staging"]);
    expect(workflow.jobs.staging?.if).toContain("refs/heads/develop");
    expect(workflow.jobs.production?.if).toContain("refs/heads/main");
  });

  test("never cancels a migration in progress and serializes each environment", () => {
    for (const [name, job] of Object.entries(workflow.jobs)) {
      expect(job.concurrency?.["cancel-in-progress"]).toBe(false);
      expect(job.concurrency?.group).toBe(`migrate-${name}`);
    }
  });

  test("applies migrate deploy with the migration URL of the environment", () => {
    expect(text).toContain(
      // biome-ignore lint/suspicious/noTemplateCurlyInString: a GitHub Actions expression, not a template.
      "DATABASE_MIGRATION_URL: ${{ secrets.DATABASE_MIGRATION_URL }}",
    );
    for (const job of Object.values(workflow.jobs)) {
      const commands = job.steps.map((step) => step.run ?? "");
      expect(
        commands.some((run) => run.includes("@ancla/db db:migrate:deploy")),
      ).toBe(true);
    }
  });

  test("only needs read access to the repository contents", () => {
    expect(workflow.permissions).toEqual({ contents: "read" });
  });
});

describe("vercel does not run migrations", () => {
  test("no build command or script in the apps calls migrate", async () => {
    for (const path of ["apps/crm/vercel.json", "apps/web/vercel.json"]) {
      const text = await Bun.file(resolve(REPO_ROOT, path)).text();
      expect(text).not.toContain("migrate");
    }
    for (const path of ["apps/crm/package.json", "apps/web/package.json"]) {
      const { scripts } = JSON.parse(
        await Bun.file(resolve(REPO_ROOT, path)).text(),
      ) as {
        scripts: Record<string, string>;
      };
      expect(scripts.build).not.toContain("migrate");
    }
  });
});

describe("backup.yml", async () => {
  const { text, workflow } = await readWorkflow("backup.yml");

  test("runs daily and by hand, against production only", () => {
    expect(Object.keys(workflow.on).sort()).toEqual([
      "schedule",
      "workflow_dispatch",
    ]);
    expect(workflow.jobs.backup?.environment).toBe("production");
  });

  test("refuses to run while the age recipient is still the marker", () => {
    expect(text).toContain("ops/backup/age-recipient.txt");
    expect(text).toContain("still has the marker");
  });

  test("encrypts before anything is written and never stores the plain dump", () => {
    expect(text).toMatch(/pg_dump"[^|]*\\\n\s+\| age -r "\$AGE_RECIPIENT" > /);
    expect(text).not.toMatch(/pg_dump"[^|]*>\s*\S/);
  });

  test("uploads with a write-only key: no read, move or delete calls", () => {
    expect(text).not.toMatch(/aws s3 (mv|rm|ls|sync)|s3api/);
    expect(text).toContain("aws s3 cp");
  });
});

describe("restore-reminder.yml", async () => {
  const { workflow } = await readWorkflow("restore-reminder.yml");

  test("runs monthly and may only write issues", () => {
    expect(Object.keys(workflow.on)).toContain("schedule");
    expect(workflow.permissions).toEqual({ issues: "write" });
  });
});

describe("ops/backup/age-recipient.txt", () => {
  test("holds either the marker or a real age public key, one per line", async () => {
    const text = await Bun.file(
      resolve(REPO_ROOT, "ops/backup/age-recipient.txt"),
    ).text();
    const lines = text
      .split("\n")
      .filter((line) => line.trim() && !line.startsWith("#"));
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line).toMatch(/^(REPLACE_WITH_AGE_PUBLIC_KEY|age1[0-9a-z]+)$/);
    }
  });
});

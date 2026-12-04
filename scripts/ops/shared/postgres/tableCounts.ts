export type TableCounts = Record<string, number>;

/** One count per table of the public schema, without needing to know the table names. */
export const TABLE_COUNTS_SQL = `
SELECT table_name || '|' || (xpath('/row/c/text()',
  query_to_xml(format('SELECT count(*) AS c FROM %I.%I', table_schema, table_name), false, true, '')
))[1]::text
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
ORDER BY table_name`;

/** Parses the `table|count` lines `TABLE_COUNTS_SQL` prints. */
export function parseTableCounts(output: string): TableCounts {
  const counts: TableCounts = {};
  for (const line of output.split("\n")) {
    const [table, count] = line.trim().split("|");
    if (table && count !== undefined) counts[table] = Number(count);
  }
  return counts;
}

/** Human-readable differences between two snapshots; empty when they are identical. */
export function compareTableCounts(
  expected: TableCounts,
  actual: TableCounts,
): string[] {
  const tables = new Set([...Object.keys(expected), ...Object.keys(actual)]);
  const differences: string[] = [];
  for (const table of [...tables].sort()) {
    if (expected[table] !== actual[table]) {
      differences.push(
        `${table}: expected ${expected[table] ?? "missing"}, got ${actual[table] ?? "missing"}`,
      );
    }
  }
  return differences;
}

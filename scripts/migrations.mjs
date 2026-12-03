import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const epoch = Date.UTC(2026, 11, 3);
export async function readMigrations() {
  const names = (await readdir("db")).filter((name) => /^\d{3}_[a-z0-9_]+\.sql$/.test(name)).sort();
  if (!names.length) throw new Error("Missing database migration");
  return Promise.all(
    names.map(async (name) => {
      const sql = await readFile("db/" + name, "utf8");
      return { name, sql, sha: createHash("sha256").update(sql).digest("hex") };
    }),
  );
}

export async function prepareHostedMigrations() {
  const entries = await readMigrations();
  await mkdir("drizzle/meta", { recursive: true });
  await Promise.all(entries.map(({ name, sql }) => writeFile("drizzle/" + name, sql)));
  const journal = {
    version: "7",
    dialect: "sqlite",
    entries: entries.map(({ name }, idx) => ({
      idx,
      version: "6",
      when: epoch + idx,
      tag: name.slice(0, -4),
      breakpoints: true,
    })),
  };
  await writeFile("drizzle/meta/_journal.json", JSON.stringify(journal, null, 2) + "\n");
}

export async function migrateLocal(sqlite) {
  sqlite.exec(
    "PRAGMA foreign_keys = ON; CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY, sha TEXT NOT NULL);",
  );
  for (const { name, sql, sha } of await readMigrations()) {
    const prior = sqlite.prepare("SELECT sha FROM local_migrations WHERE name=?").get(name);
    if (prior && prior.sha !== sha) throw new Error("Already-applied migration changed: " + name);
    if (prior) continue;
    sqlite.exec("BEGIN");
    try {
      sqlite.exec(sql);
      sqlite.prepare("INSERT INTO local_migrations (name,sha) VALUES (?,?)").run(name, sha);
      sqlite.exec("COMMIT");
    } catch (error) {
      sqlite.exec("ROLLBACK");
      throw error;
    }
  }
}

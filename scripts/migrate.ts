import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";

const databaseUrl = process.env.DATABASE_URL ?? "file:./deskflow.db";
const client = createClient({ url: databaseUrl });
const migrationsDirectory = new URL("../drizzle/", import.meta.url);
const migrationFiles = (await readdir(migrationsDirectory))
  .filter(file => /^\d+.*\.sql$/.test(file))
  .sort();

try {
  for (const file of migrationFiles) {
    const migration = await readFile(new URL(file, migrationsDirectory), "utf8");
    for (const statement of migration.split(";").map(part => part.trim()).filter(Boolean)) {
      await client.execute(statement);
    }
  }
} finally {
  await client.close();
}

console.log(`Applied ${migrationFiles.length} database migration file(s).`);

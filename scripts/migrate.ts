import "dotenv/config";
import { readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";

const databaseUrl = process.env.DATABASE_URL ?? "file:./deskflow.db";
const client = createClient({ url: databaseUrl });
const migration = await readFile(new URL("../drizzle/0000_init.sql", import.meta.url), "utf8");
for (const statement of migration.split(";").map(part => part.trim()).filter(Boolean)) {
  await client.execute(statement);
}
await client.close();
console.log("Database migration completed.");

import { createClient } from "@libsql/client";
import { readFile, readdir } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

describe("database query indexes", () => {
  const client = createClient({ url: "file::memory:" });

  beforeAll(async () => {
    const migrationFiles = (await readdir(new URL("./drizzle/", import.meta.url)))
      .filter(file => /^\\d+.*\\.sql$/.test(file))
      .sort();
    for (const file of migrationFiles) {
      const migration = await readFile(new URL(`./drizzle/${file}`, import.meta.url), "utf8");
      for (const statement of migration.split(";").map(part => part.trim()).filter(Boolean)) {
        await client.execute(statement);
      }
    }
  });

  afterAll(async () => {
    await client.close();
  });

  async function expectIndex(query: string, indexName: string) {
    const result = await client.execute(`EXPLAIN QUERY PLAN ${query}`);
    const plan = result.rows.map(row => Object.values(row).join(" ")).join(" ");
    expect(plan).toContain(indexName);
  }

  it("uses the status and deadline index for the default queue order", async () => {
    await expectIndex(
      "SELECT * FROM tickets WHERE status = 'new' ORDER BY due_at ASC",
      "tickets_status_due_at_idx",
    );
  });

  it("uses the priority and deadline index for priority-filtered queues", async () => {
    await expectIndex(
      "SELECT * FROM tickets WHERE priority = 'high' ORDER BY due_at ASC",
      "tickets_priority_due_at_idx",
    );
  });

  it("uses the assignee and deadline index for assigned queues", async () => {
    await expectIndex(
      "SELECT * FROM tickets WHERE assignee_id = 1 ORDER BY due_at ASC",
      "tickets_assignee_due_at_idx",
    );
  });

  it("uses the updated timestamp index for recent-first ordering", async () => {
    await expectIndex(
      "SELECT * FROM tickets ORDER BY updated_at DESC",
      "tickets_updated_at_idx",
    );
  });

  it("uses the composite activity index for ticket history", async () => {
    await expectIndex(
      "SELECT * FROM ticket_activities WHERE ticket_id = 1 ORDER BY created_at DESC",
      "ticket_activities_ticket_created_at_idx",
    );
  });
});

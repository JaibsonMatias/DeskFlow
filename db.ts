import { and, asc, desc, eq, gte, isNull, lt, or, sql } from "drizzle-orm";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { InsertUser as UserInsert, Ticket, ticketActivities, tickets, users } from "./drizzle/schema";
import { ENV } from "./_core/env";

const databaseUrl = process.env.DATABASE_URL ?? "file:./deskflow.db";
function createDb(uri: string) {
  const client = createClient({ url: uri });
  return drizzle(client);
}
let _db: ReturnType<typeof createDb> | null = null;
export async function getDb() { if (!_db) _db = createDb(databaseUrl); return _db; }
export async function upsertUser(user: UserInsert): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const values: UserInsert = { openId: user.openId, lastSignedIn: user.lastSignedIn ?? new Date() };
  const updateSet: Record<string, unknown> = { lastSignedIn: values.lastSignedIn };
  for (const field of ["name", "email", "loginMethod"] as const) { if (user[field] !== undefined) { values[field] = user[field]; updateSet[field] = user[field]; } }
  if (user.role !== undefined && user.role !== null) { values.role = user.role; updateSet.role = user.role; }
  if (user.openId === ENV.ownerOpenId && user.role === undefined) { values.role = "admin"; updateSet.role = "admin"; }
  await db.insert(users).values(values).onConflictDoUpdate({ target: users.openId, set: updateSet });
}
export async function getUserByOpenId(openId: string) { const db = await getDb(); if (!db) return undefined; const rows = await db.select().from(users).where(eq(users.openId, openId)).limit(1); return rows[0]; }
export async function listUsers() { const db = await getDb(); if (!db) return []; return db.select({ id: users.id, name: users.name, email: users.email }).from(users).orderBy(asc(users.name)); }
export async function listTickets(filters: { search?: string; status?: Ticket["status"]; priority?: Ticket["priority"]; assigneeId?: number; order?: "due" | "recent"; page: number; pageSize: number }) {
  const { page, pageSize } = filters;
  const empty = { items: [] as Ticket[], total: 0, page, pageSize, totalPages: 0 };
  const db = await getDb(); if (!db) return empty;
  const clauses = [];
  if (filters.search) clauses.push(or(sql`${tickets.title} like ${`%${filters.search}%`}`, sql`${tickets.description} like ${`%${filters.search}%`}`));
  if (filters.status) clauses.push(eq(tickets.status, filters.status));
  if (filters.priority) clauses.push(eq(tickets.priority, filters.priority));
  if (filters.assigneeId) clauses.push(eq(tickets.assigneeId, filters.assigneeId));
  const where = clauses.length ? and(...clauses) : undefined;
  const [items, countRows] = await Promise.all([
    db.select().from(tickets).where(where)
      .orderBy(filters.order === "recent" ? desc(tickets.updatedAt) : asc(tickets.dueAt), desc(tickets.id))
      .limit(pageSize).offset((page - 1) * pageSize),
    db.select({ count: sql<number>`count(*)` }).from(tickets).where(where),
  ]);
  const total = Number(countRows[0]?.count ?? 0);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}
export async function getTicket(id: number, page: number, pageSize: number) { const db = await getDb(); if (!db) return null; const ticketRows = await db.select().from(tickets).where(eq(tickets.id, id)).limit(1); if (!ticketRows[0]) return null; const [activities, countRows] = await Promise.all([db.select().from(ticketActivities).where(eq(ticketActivities.ticketId, id)).orderBy(desc(ticketActivities.createdAt), desc(ticketActivities.id)).limit(pageSize).offset((page - 1) * pageSize), db.select({ count: sql<number>`count(*)` }).from(ticketActivities).where(eq(ticketActivities.ticketId, id))]); const activityTotal = Number(countRows[0]?.count ?? 0); return { ticket: ticketRows[0], activities, activityTotal, activityPage: page, activityPageSize: pageSize, activityTotalPages: Math.ceil(activityTotal / pageSize) }; }
export async function getTicketSummary() { const db = await getDb(); if (!db) return { open: 0, inProgress: 0, dueSoon: 0, overdue: 0 }; const now = new Date(); const soon = new Date(now.getTime() + 24 * 60 * 60 * 1000); const [open, inProgress, dueSoon, overdue] = await Promise.all([db.select({ count: sql<number>`count(*)` }).from(tickets).where(or(eq(tickets.status, "new"), eq(tickets.status, "waiting"))), db.select({ count: sql<number>`count(*)` }).from(tickets).where(eq(tickets.status, "in_progress")), db.select({ count: sql<number>`count(*)` }).from(tickets).where(and(lt(tickets.dueAt, soon), gte(tickets.dueAt, now), sql`${tickets.status} <> 'resolved'`)), db.select({ count: sql<number>`count(*)` }).from(tickets).where(and(lt(tickets.dueAt, now), sql`${tickets.status} <> 'resolved'`))]); return { open: Number(open[0]?.count ?? 0), inProgress: Number(inProgress[0]?.count ?? 0), dueSoon: Number(dueSoon[0]?.count ?? 0), overdue: Number(overdue[0]?.count ?? 0) }; }
export async function getTicketAnalytics() {
  const db = await getDb();
  const statuses = ["new", "in_progress", "waiting", "resolved"] as const;
  const priorities = ["low", "medium", "high", "critical"] as const;
  const empty = { total: 0, resolved: 0, resolutionRate: 0, unassigned: 0, byStatus: statuses.map(status => ({ status, count: 0 })), byPriority: priorities.map(priority => ({ priority, count: 0 })), byCategory: [] as { category: string; count: number }[] };
  if (!db) return empty;
  const [totalRows, resolvedRows, unassignedRows, statusRows, priorityRows, categoryRows] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(tickets),
    db.select({ count: sql<number>`count(*)` }).from(tickets).where(eq(tickets.status, "resolved")),
    db.select({ count: sql<number>`count(*)` }).from(tickets).where(isNull(tickets.assigneeId)),
    db.select({ status: tickets.status, count: sql<number>`count(*)` }).from(tickets).groupBy(tickets.status),
    db.select({ priority: tickets.priority, count: sql<number>`count(*)` }).from(tickets).groupBy(tickets.priority),
    db.select({ category: tickets.category, count: sql<number>`count(*)` }).from(tickets).groupBy(tickets.category).orderBy(desc(sql`count(*)`)),
  ]);
  const total = Number(totalRows[0]?.count ?? 0);
  const resolved = Number(resolvedRows[0]?.count ?? 0);
  const statusCounts = new Map(statusRows.map(row => [row.status, Number(row.count)]));
  const priorityCounts = new Map(priorityRows.map(row => [row.priority, Number(row.count)]));
  return {
    total,
    resolved,
    resolutionRate: total ? Math.round((resolved / total) * 100) : 0,
    unassigned: Number(unassignedRows[0]?.count ?? 0),
    byStatus: statuses.map(status => ({ status, count: statusCounts.get(status) ?? 0 })),
    byPriority: priorities.map(priority => ({ priority, count: priorityCounts.get(priority) ?? 0 })),
    byCategory: categoryRows.map(row => ({ category: row.category, count: Number(row.count) })),
  };
}
export async function createTicket(input: typeof tickets.$inferInsert, activity: Omit<typeof ticketActivities.$inferInsert, "ticketId">) { const db = await getDb(); if (!db) throw new Error("Database is not available"); return db.transaction(async tx => { const created = await tx.insert(tickets).values(input).returning({ id: tickets.id }); const id = created[0].id; await tx.insert(ticketActivities).values({ ...activity, ticketId: id }); return id; }); }
export async function updateTicket(id: number, changes: Partial<Pick<Ticket, "status" | "priority" | "assigneeId">>, activity: Omit<typeof ticketActivities.$inferInsert, "ticketId">): Promise<boolean> { const db = await getDb(); if (!db) throw new Error("Database is not available"); return db.transaction(async tx => { const updated = await tx.update(tickets).set(changes).where(eq(tickets.id, id)).returning({ id: tickets.id }); if (updated.length === 0) return false; await tx.insert(ticketActivities).values({ ...activity, ticketId: id }); return true; }); }

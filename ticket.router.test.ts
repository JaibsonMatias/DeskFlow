import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const dbMocks = vi.hoisted(() => ({
  createTicket: vi.fn(),
  getTicket: vi.fn(),
  getTicketAnalytics: vi.fn(),
  getTicketSummary: vi.fn(),
  listTickets: vi.fn(),
  listUsers: vi.fn(),
  updateTicket: vi.fn(),
}));

vi.mock("./db", () => dbMocks);

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createContext(user: TrpcContext["user"] = {
  id: 7,
  openId: "operator-7",
  email: "operator@example.com",
  name: "Operator",
  loginMethod: "manus",
  role: "user",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
} as AuthenticatedUser): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("ticket procedures", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects protected list access without an authenticated user", async () => {
    const caller = appRouter.createCaller(createContext(null));

    await expect(caller.ticket.list({ order: "due" })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    expect(dbMocks.listTickets).not.toHaveBeenCalled();
  });

  it("forwards validated filters including assignee and ordering", async () => {
    dbMocks.listTickets.mockResolvedValue({ items: [], total: 0, page: 2, pageSize: 10, totalPages: 0 });
    const caller = appRouter.createCaller(createContext());

    await caller.ticket.list({ search: " estoque ", status: "waiting", priority: "high", assigneeId: 12, order: "recent", page: 2, pageSize: 10 });

    expect(dbMocks.listTickets).toHaveBeenCalledWith({
      search: "estoque",
      status: "waiting",
      priority: "high",
      assigneeId: 12,
      order: "recent",
      page: 2,
      pageSize: 10,
    });
  });

  it("applies safe pagination defaults and rejects oversized pages", async () => {
    dbMocks.listTickets.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25, totalPages: 0 });
    const caller = appRouter.createCaller(createContext());

    await caller.ticket.list({});
    expect(dbMocks.listTickets).toHaveBeenCalledWith({ order: "due", page: 1, pageSize: 25 });
    await expect(caller.ticket.list({ pageSize: 101 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("applies safe activity pagination defaults and rejects oversized pages", async () => {
    dbMocks.getTicket.mockResolvedValue({ ticket: { id: 41 }, activities: [], activityTotal: 0, activityPage: 1, activityPageSize: 10, activityTotalPages: 0 });
    const caller = appRouter.createCaller(createContext());

    await caller.ticket.byId({ id: 41 });
    expect(dbMocks.getTicket).toHaveBeenCalledWith(41, 1, 10);
    await expect(caller.ticket.byId({ id: 41, pageSize: 51 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("returns operational analytics only to authenticated users", async () => {
    const analytics = {
      total: 4,
      resolved: 2,
      resolutionRate: 50,
      unassigned: 1,
      byStatus: [
        { status: "new" as const, count: 1 },
        { status: "in_progress" as const, count: 1 },
        { status: "waiting" as const, count: 0 },
        { status: "resolved" as const, count: 2 },
      ],
      byPriority: [
        { priority: "low" as const, count: 0 },
        { priority: "medium" as const, count: 2 },
        { priority: "high" as const, count: 1 },
        { priority: "critical" as const, count: 1 },
      ],
      byCategory: [{ category: "Operação", count: 4 }],
    };
    dbMocks.getTicketAnalytics.mockResolvedValue(analytics);

    await expect(appRouter.createCaller(createContext()).ticket.analytics()).resolves.toEqual(analytics);
    expect(dbMocks.getTicketAnalytics).toHaveBeenCalledOnce();
  });

  it("rejects invalid ticket input before touching persistence", async () => {
    const caller = appRouter.createCaller(createContext());

    await expect(caller.ticket.create({
      title: "x",
      description: "ok",
      category: "Operação",
      priority: "medium",
      dueAt: new Date(),
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(dbMocks.createTicket).not.toHaveBeenCalled();
  });

  it("rejects an SLA deadline that is already in the past", async () => {
    const caller = appRouter.createCaller(createContext());

    await expect(caller.ticket.create({
      title: "Prazo expirado",
      description: "O prazo informado já passou.",
      category: "Operação",
      priority: "medium",
      dueAt: new Date(Date.now() - 60_000),
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(dbMocks.createTicket).not.toHaveBeenCalled();
  });


  it("rejects an invalid SLA date before touching persistence", async () => {
    const caller = appRouter.createCaller(createContext());

    await expect(caller.ticket.create({
      title: "Data inválida",
      description: "O valor de prazo não representa uma data.",
      category: "Operação",
      priority: "medium",
      dueAt: new Date("invalid-date"),
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(dbMocks.createTicket).not.toHaveBeenCalled();
  });

  it("creates a ticket with the authenticated actor and assignment", async () => {
    dbMocks.createTicket.mockResolvedValue(41);
    const caller = appRouter.createCaller(createContext());
    const dueAt = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

    const result = await caller.ticket.create({
      title: "Pedido não aparece no estoque",
      description: "A equipe comercial não consegue confirmar a disponibilidade.",
      category: "Operação",
      priority: "high",
      assigneeId: 12,
      dueAt,
    });

    expect(result).toBe(41);
    expect(dbMocks.createTicket).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Pedido não aparece no estoque",
        status: "new",
        priority: "high",
        assigneeId: 12,
        createdById: 7,
        dueAt,
      }),
      { actorId: 7, kind: "created", message: "Chamado criado" },
    );
  });

  it("rejects updates without any changed field", async () => {
    const caller = appRouter.createCaller(createContext());

    await expect(caller.ticket.update({ id: 41 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(dbMocks.getTicket).not.toHaveBeenCalled();
    expect(dbMocks.updateTicket).not.toHaveBeenCalled();
  });

  it("returns not found when the ticket disappears before the atomic update", async () => {
    dbMocks.updateTicket.mockResolvedValue(false);
    const caller = appRouter.createCaller(createContext());

    await expect(caller.ticket.update({ id: 404, status: "resolved" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(dbMocks.updateTicket).toHaveBeenCalledOnce();
    expect(dbMocks.getTicket).not.toHaveBeenCalled();
  });

  it("updates assignment and records the authenticated actor", async () => {
    dbMocks.updateTicket.mockResolvedValue(true);
    const caller = appRouter.createCaller(createContext());

    await caller.ticket.update({ id: 41, status: "in_progress", assigneeId: 12 });

    expect(dbMocks.getTicket).not.toHaveBeenCalled();
    expect(dbMocks.updateTicket).toHaveBeenCalledWith(
      41,
      { status: "in_progress", assigneeId: 12 },
      { actorId: 7, kind: "note", message: "Atualizado: status → in_progress, assigneeId → 12" },
    );
  });
});

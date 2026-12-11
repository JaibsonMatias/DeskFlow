import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createTicket, getTicket, getTicketAnalytics, getTicketSummary, listTickets, listUsers, updateTicket } from "./db";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";

const status = z.enum(["new", "in_progress", "waiting", "resolved"]);
const priority = z.enum(["low", "medium", "high", "critical"]);
const ticketId = z.number().int().positive();

export const appRouter = router({
  system: router({ health: publicProcedure.query(() => ({ status: "ok" })) }),
  auth: router({ me: publicProcedure.query(opts => opts.ctx.user), logout: publicProcedure.mutation(({ ctx }) => { ctx.res.clearCookie(COOKIE_NAME, { ...getSessionCookieOptions(ctx.req), maxAge: -1 }); return { success: true } as const; }) }),
  ticket: router({
    summary: protectedProcedure.query(() => getTicketSummary()),
    analytics: protectedProcedure.query(() => getTicketAnalytics()),
    assignees: protectedProcedure.query(() => listUsers()),
    list: protectedProcedure.input(z.object({ search: z.string().trim().max(100).optional(), status: status.optional(), priority: priority.optional(), assigneeId: z.number().int().positive().optional(), order: z.enum(["due", "recent"]).default("due"), page: z.number().int().positive().default(1), pageSize: z.number().int().min(1).max(100).default(25) })).query(({ input }) => listTickets(input)),
    byId: protectedProcedure.input(z.object({ id: ticketId, page: z.number().int().positive().default(1), pageSize: z.number().int().min(1).max(50).default(10) })).query(({ input }) => getTicket(input.id, input.page, input.pageSize)),
    create: protectedProcedure.input(
      z.object({
        title: z.string().trim().min(3).max(160),
        description: z.string().trim().min(5).max(5000),
        category: z.string().trim().min(2).max(80),
        priority,
        assigneeId: z.number().int().positive().nullable().optional(),
        dueAt: z.coerce.date(),
      }).refine(input => input.dueAt.getTime() > Date.now(), {
        message: "O prazo do SLA deve estar no futuro.",
        path: ["dueAt"],
      }),
    ).mutation(({ ctx, input }) => createTicket({ ...input, status: "new", createdById: ctx.user.id, assigneeId: input.assigneeId ?? null }, { actorId: ctx.user.id, kind: "created", message: "Chamado criado" })),
    update: protectedProcedure.input(
      z.object({
        id: ticketId,
        status: status.optional(),
        priority: priority.optional(),
        assigneeId: z.number().int().positive().nullable().optional(),
      }).refine(({ status, priority, assigneeId }) => status !== undefined || priority !== undefined || assigneeId !== undefined, {
        message: "Informe ao menos um campo para atualizar.",
      }),
    ).mutation(async ({ ctx, input }) => {
      const { id, ...changes } = input;
      const changed = Object.entries(changes).filter(([, value]) => value !== undefined);
      const message = `Atualizado: ${changed.map(([key, value]) => `${key} → ${value ?? "sem responsável"}`).join(", ")}`;
      const updated = await updateTicket(id, changes, { actorId: ctx.user.id, kind: "note", message });
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Chamado não encontrado." });
      return { success: true };
    }),
  }),
});
export type AppRouter = typeof appRouter;

import type { FastifyInstance } from "fastify";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { reminders } from "../db/schema.js";
import { buildBoard } from "../lib/rent.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { deliverReminder } from "../lib/reminders.js";

export async function reminderRoutes(app: FastifyInstance) {
  const managers = { preHandler: [requireUser, requireRole("owner", "agent")] };

  app.post("/reminders", managers, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const body = z.object({ leaseId: z.string().uuid() }).parse(request.body);

    const board = await buildBoard(workspaceId);
    const entry = board.entries.find((e) => e.leaseId === body.leaseId);
    if (!entry) {
      return reply.code(404).send({ error: "not_found", message: "This lease has no outstanding rent" });
    }

    return deliverReminder({ workspaceId, entry, createdBy: request.user!.id });
  });

  app.get("/reminders/:id", { preHandler: requireUser }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).parse(request.params);
    const [row] = await db
      .select({
        id: reminders.id,
        mode: reminders.mode,
        status: reminders.status,
        sentAt: reminders.sentAt,
        error: reminders.error,
      })
      .from(reminders)
      .where(and(eq(reminders.id, params.id), eq(reminders.workspaceId, workspaceOf(request))))
      .limit(1);
    if (!row) return reply.code(404).send({ error: "not_found", message: "Reminder not found" });
    return row;
  });
}

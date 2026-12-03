import type { FastifyInstance } from "fastify";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { users, workspaces } from "../db/schema.js";
import { requireAdmin } from "../lib/guards.js";

const idParams = z.object({ id: z.string().uuid("Unknown request") });

async function review(id: string, status: "active" | "denied") {
  const [updated] = await db
    .update(users)
    .set({ status })
    .where(and(eq(users.id, id), eq(users.status, "pending")))
    .returning({ id: users.id, email: users.email, name: users.name });
  return updated ?? null;
}

export async function adminRoutes(app: FastifyInstance) {
  app.get("/admin/registrations", { preHandler: requireAdmin }, async () => {
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        createdAt: users.createdAt,
        moveInDate: users.moveInDate,
        preferredUnit: users.preferredUnit,
        workspaceName: workspaces.name,
      })
      .from(users)
      .leftJoin(workspaces, eq(users.workspaceId, workspaces.id))
      .where(eq(users.status, "pending"))
      .orderBy(desc(users.createdAt));

    return { pending: rows.length, requests: rows };
  });

  app.get("/admin/registrations/count", { preHandler: requireAdmin }, async () => {
    const rows = await db.select({ id: users.id }).from(users).where(eq(users.status, "pending"));
    return { pending: rows.length };
  });

  app.post("/admin/registrations/:id/approve", { preHandler: requireAdmin }, async (request, reply) => {
    const { id } = idParams.parse(request.params);
    const updated = await review(id, "active");
    if (!updated) {
      return reply.code(404).send({ error: "not_found", message: "That request is no longer pending" });
    }
    return { ok: true, approved: { id: updated.id, name: updated.name, email: updated.email } };
  });

  app.post("/admin/registrations/:id/deny", { preHandler: requireAdmin }, async (request, reply) => {
    const { id } = idParams.parse(request.params);
    const updated = await review(id, "denied");
    if (!updated) {
      return reply.code(404).send({ error: "not_found", message: "That request is no longer pending" });
    }
    return { ok: true, denied: { id: updated.id, name: updated.name, email: updated.email } };
  });
}

import type { FastifyInstance } from "fastify";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { users, workspaces } from "../db/schema.js";
import { isAdminAccount, requireAdmin } from "../lib/guards.js";

const idParams = z.object({ id: z.string().uuid("Unknown account") });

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

  app.get("/admin/accounts", { preHandler: requireAdmin }, async () => {
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        status: users.status,
        isAdmin: users.isAdmin,
        createdAt: users.createdAt,
        workspaceName: workspaces.name,
      })
      .from(users)
      .leftJoin(workspaces, eq(users.workspaceId, workspaces.id))
      .where(inArray(users.status, ["active", "denied"]))
      .orderBy(desc(users.createdAt));

    return {
      approved: rows.filter((row) => row.status === "active"),
      revoked: rows.filter((row) => row.status === "denied"),
    };
  });

  app.post("/admin/accounts/:id/revoke", { preHandler: requireAdmin }, async (request, reply) => {
    const { id } = idParams.parse(request.params);
    if (id === request.user!.id) {
      return reply.code(400).send({ error: "self_revoke", message: "You cannot remove access from your own account" });
    }
    const [target] = await db.select({ email: users.email, isAdmin: users.isAdmin }).from(users).where(eq(users.id, id)).limit(1);
    if (!target) return reply.code(404).send({ error: "not_found", message: "Account not found" });
    if (isAdminAccount(target)) {
      return reply.code(400).send({ error: "owner_account", message: "The platform owner account cannot be revoked" });
    }
    const [updated] = await db
      .update(users)
      .set({ status: "denied" })
      .where(and(eq(users.id, id), eq(users.status, "active")))
      .returning({ id: users.id, name: users.name, email: users.email });
    if (!updated) return reply.code(404).send({ error: "not_found", message: "That account is not approved" });
    return { ok: true, revoked: updated };
  });

  app.post("/admin/accounts/:id/restore", { preHandler: requireAdmin }, async (request, reply) => {
    const { id } = idParams.parse(request.params);
    const [updated] = await db
      .update(users)
      .set({ status: "active" })
      .where(and(eq(users.id, id), eq(users.status, "denied")))
      .returning({ id: users.id, name: users.name, email: users.email });
    if (!updated) return reply.code(404).send({ error: "not_found", message: "That account is not removed" });
    return { ok: true, restored: updated };
  });
}

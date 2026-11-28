import type { FastifyInstance } from "fastify";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { announcements, tenants, userSettings, users, workspaces } from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { initials } from "../lib/money.js";
import { whatsappConfigured } from "../lib/whatsapp.js";

export async function workspaceRoutes(app: FastifyInstance) {
  app.get("/team", { preHandler: [requireUser, requireRole("owner", "agent")] }, async (request) => {
    const workspaceId = workspaceOf(request);
    const members = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(and(eq(users.workspaceId, workspaceId), inArray(users.role, ["owner", "agent", "caretaker"])))
      .orderBy(users.createdAt);

    const tenantRows = await db
      .select({ id: tenants.id, name: tenants.name, phone: tenants.phone, email: tenants.email })
      .from(tenants)
      .where(eq(tenants.workspaceId, workspaceId))
      .orderBy(tenants.name);

    const [workspace] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);

    return {
      workspace,
      members: members.map((m) => ({ ...m, initials: initials(m.name) })),
      tenants: tenantRows.map((t) => ({ ...t, initials: initials(t.name) })),
    };
  });

  app.get("/settings", { preHandler: requireUser }, async (request) => {
    const user = request.user!;
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, user.id)).limit(1);
    return {
      user,
      settings: settings ?? { whatsapp: true, sms: true, email: true, reminderDays: 3 },
      integrations: {
        paystack: Boolean(process.env.PAYSTACK_SECRET_KEY),
        whatsapp: whatsappConfigured(),
        sms: false,
      },
    };
  });

  app.patch("/settings/notifications", { preHandler: requireUser }, async (request) => {
    const body = z
      .object({
        whatsapp: z.boolean().optional(),
        sms: z.boolean().optional(),
        email: z.boolean().optional(),
        reminderDays: z.number().int().min(1).max(30).optional(),
      })
      .parse(request.body);
    const userId = request.user!.id;
    const [updated] = await db
      .insert(userSettings)
      .values({ userId, ...body })
      .onConflictDoUpdate({ target: userSettings.userId, set: body })
      .returning();
    return { settings: updated };
  });

  app.patch(
    "/workspace",
    { preHandler: [requireUser, requireRole("owner", "agent")] },
    async (request) => {
      const workspaceId = workspaceOf(request);
      const body = z
        .object({
          name: z
            .string()
            .trim()
            .min(2, "Enter a workspace name")
            .max(60, "Keep the workspace name under 60 characters"),
        })
        .parse(request.body);
      const [updated] = await db
        .update(workspaces)
        .set({ name: body.name })
        .where(eq(workspaces.id, workspaceId))
        .returning();
      return { workspace: { id: updated.id, name: updated.name } };
    },
  );

  app.get("/announcements", { preHandler: [requireUser, requireRole("owner", "agent")] }, async (request) => {
    const workspaceId = workspaceOf(request);
    const rows = await db
      .select({
        id: announcements.id,
        title: announcements.title,
        body: announcements.body,
        createdAt: announcements.createdAt,
        authorName: users.name,
      })
      .from(announcements)
      .leftJoin(users, eq(announcements.authorId, users.id))
      .where(eq(announcements.workspaceId, workspaceId))
      .orderBy(desc(announcements.createdAt));
    return { announcements: rows };
  });

  app.post(
    "/announcements",
    { preHandler: [requireUser, requireRole("owner", "agent")] },
    async (request, reply) => {
      const workspaceId = workspaceOf(request);
      const body = z
        .object({ title: z.string().min(3), body: z.string().min(3).max(2000) })
        .parse(request.body);
      const [created] = await db
        .insert(announcements)
        .values({ workspaceId, title: body.title.trim(), body: body.body.trim(), authorId: request.user!.id })
        .returning();
      return reply.code(201).send({ announcement: created });
    },
  );
}

import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../db/index.js";
import {
  activity,
  leases,
  maintenanceMessages,
  maintenanceRequests,
  properties,
  tenants,
  units,
  users,
} from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { initials } from "../lib/money.js";

const reporter = alias(users, "reporter");
const assignee = alias(users, "assignee");

export async function repairRoutes(app: FastifyInstance) {
  app.get("/repairs", { preHandler: [requireUser, requireRole("owner", "agent")] }, async (request) => {
    const workspaceId = workspaceOf(request);
    const rows = await db
      .select({
        id: maintenanceRequests.id,
        title: maintenanceRequests.title,
        category: maintenanceRequests.category,
        description: maintenanceRequests.description,
        urgency: maintenanceRequests.urgency,
        status: maintenanceRequests.status,
        photos: maintenanceRequests.photos,
        createdAt: maintenanceRequests.createdAt,
        resolvedAt: maintenanceRequests.resolvedAt,
        unitId: maintenanceRequests.unitId,
        unitLabel: units.label,
        propertyName: properties.name,
        reporterName: reporter.name,
        reporterId: maintenanceRequests.reportedBy,
        assigneeId: maintenanceRequests.assigneeId,
        assigneeName: assignee.name,
      })
      .from(maintenanceRequests)
      .leftJoin(units, eq(maintenanceRequests.unitId, units.id))
      .leftJoin(properties, eq(units.propertyId, properties.id))
      .leftJoin(reporter, eq(maintenanceRequests.reportedBy, reporter.id))
      .leftJoin(assignee, eq(maintenanceRequests.assigneeId, assignee.id))
      .where(eq(maintenanceRequests.workspaceId, workspaceId))
      .orderBy(desc(maintenanceRequests.createdAt));

    const counts = {
      all: rows.length,
      new: rows.filter((r) => r.status === "new").length,
      in_progress: rows.filter((r) => r.status === "assigned" || r.status === "in_progress").length,
      resolved: rows.filter((r) => r.status === "resolved").length,
    };

    return {
      repairs: rows.map((r) => ({
        ...r,
        reporterInitials: r.reporterName ? initials(r.reporterName) : "—",
        assigneeInitials: r.assigneeName ? initials(r.assigneeName) : null,
      })),
      counts,
    };
  });

  app.get("/repairs/:id", { preHandler: requireUser }, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const [row] = await db
      .select({
        id: maintenanceRequests.id,
        title: maintenanceRequests.title,
        category: maintenanceRequests.category,
        description: maintenanceRequests.description,
        urgency: maintenanceRequests.urgency,
        status: maintenanceRequests.status,
        photos: maintenanceRequests.photos,
        createdAt: maintenanceRequests.createdAt,
        resolvedAt: maintenanceRequests.resolvedAt,
        unitLabel: units.label,
        propertyName: properties.name,
        reporterName: reporter.name,
        reporterId: maintenanceRequests.reportedBy,
        assigneeId: maintenanceRequests.assigneeId,
        assigneeName: assignee.name,
        assigneePhone: assignee.phone,
      })
      .from(maintenanceRequests)
      .leftJoin(units, eq(maintenanceRequests.unitId, units.id))
      .leftJoin(properties, eq(units.propertyId, properties.id))
      .leftJoin(reporter, eq(maintenanceRequests.reportedBy, reporter.id))
      .leftJoin(assignee, eq(maintenanceRequests.assigneeId, assignee.id))
      .where(and(eq(maintenanceRequests.id, id), eq(maintenanceRequests.workspaceId, workspaceId)))
      .limit(1);
    if (!row) return reply.code(404).send({ error: "not_found", message: "Request not found" });

    const role = request.user!.role;
    if (role === "tenant" && row.reporterId !== request.user!.id) {
      return reply.code(403).send({ error: "forbidden", message: "You can only view your own requests" });
    }
    if (role === "caretaker" && row.assigneeId !== request.user!.id) {
      return reply.code(403).send({ error: "forbidden", message: "This request is not assigned to you" });
    }

    const messages = await db
      .select({
        id: maintenanceMessages.id,
        body: maintenanceMessages.body,
        createdAt: maintenanceMessages.createdAt,
        authorId: maintenanceMessages.authorId,
        authorName: users.name,
        authorRole: users.role,
      })
      .from(maintenanceMessages)
      .leftJoin(users, eq(maintenanceMessages.authorId, users.id))
      .where(eq(maintenanceMessages.requestId, id))
      .orderBy(asc(maintenanceMessages.createdAt));

    const team =
      role === "owner" || role === "agent"
        ? await db
            .select({ id: users.id, name: users.name, role: users.role })
            .from(users)
            .where(and(eq(users.workspaceId, workspaceId), inArray(users.role, ["owner", "agent", "caretaker"])))
        : [];

    return {
      repair: {
        ...row,
        reporterInitials: row.reporterName ? initials(row.reporterName) : "—",
        assigneeInitials: row.assigneeName ? initials(row.assigneeName) : null,
      },
      messages,
      team,
    };
  });

  app.post("/repairs", { preHandler: requireUser }, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const body = z
      .object({
        unitId: z.string().uuid().optional(),
        title: z.string().min(3, "Describe the problem in a few words"),
        category: z.enum(["plumbing", "electrical", "security", "other"]).default("other"),
        description: z.string().max(2000).default(""),
        urgency: z.enum(["normal", "urgent"]).default("normal"),
        photos: z.array(z.string()).max(3).optional(),
      })
      .parse(request.body);

    let unitId = body.unitId ?? null;
    if (request.user!.role === "tenant") {
      const [row] = await db
        .select({ unitId: leases.unitId })
        .from(leases)
        .innerJoin(tenants, eq(leases.tenantId, tenants.id))
        .where(and(eq(tenants.userId, request.user!.id), eq(leases.status, "active")))
        .limit(1);
      unitId = row?.unitId ?? null;
    } else if (unitId) {
      const [unitRow] = await db
        .select({ id: units.id })
        .from(units)
        .innerJoin(properties, eq(units.propertyId, properties.id))
        .where(and(eq(units.id, unitId), eq(properties.workspaceId, workspaceId)))
        .limit(1);
      if (!unitRow) {
        return reply.code(400).send({ error: "invalid_unit", message: "Choose a unit in this workspace" });
      }
    }

    const [repair] = await db
      .insert(maintenanceRequests)
      .values({
        workspaceId,
        unitId,
        title: body.title.trim(),
        category: body.category,
        description: body.description.trim(),
        urgency: body.urgency,
        reportedBy: request.user!.id,
        photos: body.photos ?? [],
      })
      .returning();

    await db.insert(activity).values({
      workspaceId,
      type: "repair",
      title: "New repair request",
      subtitle: body.title.trim(),
    });

    const [created] = await db
      .select({ unitLabel: units.label, propertyName: properties.name })
      .from(maintenanceRequests)
      .leftJoin(units, eq(maintenanceRequests.unitId, units.id))
      .leftJoin(properties, eq(units.propertyId, properties.id))
      .where(eq(maintenanceRequests.id, repair.id))
      .limit(1);

    return reply.code(201).send({ repair: { ...repair, ...created } });
  });

  app.patch(
    "/repairs/:id",
    { preHandler: [requireUser, requireRole("owner", "agent", "caretaker")] },
    async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const body = z
      .object({
        status: z.enum(["new", "assigned", "in_progress", "resolved"]).optional(),
        assigneeId: z.string().uuid().nullable().optional(),
      })
      .parse(request.body);

    const [existing] = await db
      .select()
      .from(maintenanceRequests)
      .where(and(eq(maintenanceRequests.id, id), eq(maintenanceRequests.workspaceId, workspaceId)))
      .limit(1);
    if (!existing) return reply.code(404).send({ error: "not_found", message: "Request not found" });

    if (request.user!.role === "caretaker") {
      if (existing.assigneeId !== request.user!.id) {
        return reply.code(403).send({ error: "forbidden", message: "This request is not assigned to you" });
      }
      if (body.assigneeId !== undefined) {
        return reply.code(403).send({ error: "forbidden", message: "Only a manager can reassign requests" });
      }
    }

    if (body.assigneeId) {
      const [staff] = await db
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            eq(users.id, body.assigneeId),
            eq(users.workspaceId, workspaceId),
            inArray(users.role, ["owner", "agent", "caretaker"]),
          ),
        )
        .limit(1);
      if (!staff) {
        return reply.code(400).send({ error: "invalid_assignee", message: "Pick a team member from this workspace" });
      }
    }

    const patch: Partial<typeof maintenanceRequests.$inferInsert> = {};
    if (body.assigneeId !== undefined) {
      patch.assigneeId = body.assigneeId;
      if (body.assigneeId && !body.status) patch.status = "assigned";
    }
    if (body.status) {
      patch.status = body.status;
      patch.resolvedAt = body.status === "resolved" ? new Date() : null;
    }

    const [updated] = await db.update(maintenanceRequests).set(patch).where(eq(maintenanceRequests.id, id)).returning();

    if (body.status) {
      await db.insert(activity).values({
        workspaceId,
        type: "repair",
        title: body.status === "resolved" ? "Repair resolved" : "Repair updated",
        subtitle: `${existing.title} · ${body.status.replace("_", " ")}`,
      });
    }

    return { repair: updated };
    },
  );

  app.post("/repairs/:id/messages", { preHandler: requireUser }, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const body = z.object({ body: z.string().min(1, "Write a message").max(2000) }).parse(request.body);
    const [existing] = await db
      .select({
        id: maintenanceRequests.id,
        reportedBy: maintenanceRequests.reportedBy,
        assigneeId: maintenanceRequests.assigneeId,
      })
      .from(maintenanceRequests)
      .where(and(eq(maintenanceRequests.id, id), eq(maintenanceRequests.workspaceId, workspaceId)))
      .limit(1);
    if (!existing) return reply.code(404).send({ error: "not_found", message: "Request not found" });

    const role = request.user!.role;
    if (role === "tenant" && existing.reportedBy !== request.user!.id) {
      return reply.code(403).send({ error: "forbidden", message: "You can only comment on your own requests" });
    }
    if (role === "caretaker" && existing.assigneeId !== request.user!.id) {
      return reply.code(403).send({ error: "forbidden", message: "This request is not assigned to you" });
    }

    const [message] = await db
      .insert(maintenanceMessages)
      .values({ requestId: id, authorId: request.user!.id, body: body.body.trim() })
      .returning();

    return reply.code(201).send({
      message: { ...message, authorName: request.user!.name, authorRole: request.user!.role },
    });
  });
}

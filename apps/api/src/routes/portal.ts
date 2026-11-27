import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, gte, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  announcements,
  charges,
  leases,
  maintenanceRequests,
  paymentAttempts,
  payments,
  properties,
  tenants,
  units,
  users,
} from "../db/schema.js";
import { requireRole, requireUser } from "../lib/guards.js";
import { initials, todayISO } from "../lib/money.js";
import { pickCurrentCharge } from "../lib/rent.js";

export async function portalRoutes(app: FastifyInstance) {
  app.get("/me/lease", { preHandler: requireUser }, async (request, reply) => {
    const user = request.user!;
    const [tenant] = await db
      .select()
      .from(tenants)
      .where(eq(tenants.userId, user.id))
      .limit(1);

    const [row] = tenant
      ? await db
          .select({ lease: leases, unit: units, property: properties, tenant: tenants })
          .from(leases)
          .innerJoin(units, eq(leases.unitId, units.id))
          .innerJoin(properties, eq(units.propertyId, properties.id))
          .innerJoin(tenants, eq(leases.tenantId, tenants.id))
          .where(and(eq(leases.tenantId, tenant.id), eq(leases.status, "active")))
          .limit(1)
      : [];

    if (!row) {
      return reply.code(404).send({
        error: "no_lease",
        message: "No active lease is linked to this account yet",
      });
    }

    const chargeRows = await db
      .select()
      .from(charges)
      .where(eq(charges.leaseId, row.lease.id))
      .orderBy(asc(charges.dueDate));
    const paymentRows = await db
      .select()
      .from(payments)
      .where(eq(payments.leaseId, row.lease.id))
      .orderBy(desc(payments.paidAt));

    const paidByCharge = new Map<string, number>();
    for (const p of paymentRows) {
      if (p.chargeId)
        paidByCharge.set(p.chargeId, (paidByCharge.get(p.chargeId) ?? 0) + Number(p.amountKobo));
    }

    const today = todayISO();
    const ledger = chargeRows.map((c) => {
      const amountKobo = Number(c.amountKobo);
      const paidKobo = Math.min(paidByCharge.get(c.id) ?? 0, amountKobo);
      const balanceKobo = amountKobo - paidKobo;
      return {
        ...c,
        amountKobo,
        paidKobo,
        balanceKobo,
        status:
          balanceKobo <= 0 ? "paid" : c.dueDate < today ? "overdue" : paidKobo > 0 ? "partial" : "due",
      };
    });

    const current = pickCurrentCharge(ledger, paidByCharge, today.slice(0, 7));

    const repairRows = await db
      .select()
      .from(maintenanceRequests)
      .where(and(eq(maintenanceRequests.unitId, row.unit.id), eq(maintenanceRequests.reportedBy, user.id)))
      .orderBy(desc(maintenanceRequests.createdAt));

    const [pending] = await db
      .select({
        reference: paymentAttempts.reference,
        amountKobo: paymentAttempts.amountKobo,
        createdAt: paymentAttempts.createdAt,
      })
      .from(paymentAttempts)
      .where(
        and(
          eq(paymentAttempts.leaseId, row.lease.id),
          eq(paymentAttempts.status, "pending"),
          gte(paymentAttempts.createdAt, new Date(Date.now() - 30 * 60 * 1000)),
        ),
      )
      .orderBy(desc(paymentAttempts.createdAt))
      .limit(1);

    return {
      tenant: { ...row.tenant, initials: initials(row.tenant.name) },
      lease: { ...row.lease, rentKobo: Number(row.lease.rentKobo) },
      unit: { ...row.unit, rentKobo: Number(row.unit.rentKobo) },
      property: row.property,
      currentCharge: current ?? null,
      ledger,
      receipts: paymentRows.map((p) => ({ ...p, amountKobo: Number(p.amountKobo) })),
      repairs: repairRows,
      pendingPayment: pending ? { ...pending, amountKobo: Number(pending.amountKobo) } : null,
    };
  });

  app.get("/me/repairs", { preHandler: requireUser }, async (request) => {
    const user = request.user!;
    const rows = await db
      .select({
        id: maintenanceRequests.id,
        title: maintenanceRequests.title,
        category: maintenanceRequests.category,
        description: maintenanceRequests.description,
        urgency: maintenanceRequests.urgency,
        status: maintenanceRequests.status,
        createdAt: maintenanceRequests.createdAt,
        unitLabel: units.label,
        propertyName: properties.name,
        assigneeName: users.name,
      })
      .from(maintenanceRequests)
      .leftJoin(units, eq(maintenanceRequests.unitId, units.id))
      .leftJoin(properties, eq(units.propertyId, properties.id))
      .leftJoin(users, eq(maintenanceRequests.assigneeId, users.id))
      .where(eq(maintenanceRequests.reportedBy, user.id))
      .orderBy(desc(maintenanceRequests.createdAt));
    return { repairs: rows };
  });

  app.get("/me/tasks", { preHandler: requireUser }, async (request) => {
    const user = request.user!;
    const rows = await db
      .select({
        id: maintenanceRequests.id,
        title: maintenanceRequests.title,
        description: maintenanceRequests.description,
        urgency: maintenanceRequests.urgency,
        status: maintenanceRequests.status,
        createdAt: maintenanceRequests.createdAt,
        unitLabel: units.label,
        propertyName: properties.name,
        reporterName: tenants.name,
      })
      .from(maintenanceRequests)
      .leftJoin(units, eq(maintenanceRequests.unitId, units.id))
      .leftJoin(properties, eq(units.propertyId, properties.id))
      .leftJoin(tenants, eq(maintenanceRequests.reportedBy, tenants.userId))
      .where(eq(maintenanceRequests.assigneeId, user.id))
      .orderBy(desc(maintenanceRequests.createdAt));
    return { tasks: rows, openCount: rows.filter((r) => r.status !== "resolved").length };
  });

  app.get("/me/announcements", { preHandler: requireUser }, async (request) => {
    const workspaceId = request.user!.workspaceId;
    if (!workspaceId) return { announcements: [] };
    const rows = await db
      .select()
      .from(announcements)
      .where(eq(announcements.workspaceId, workspaceId))
      .orderBy(desc(announcements.createdAt));
    return { announcements: rows };
  });

  app.get(
    "/me/directory",
    { preHandler: [requireUser, requireRole("owner", "agent", "caretaker")] },
    async (request) => {
    const workspaceId = request.user!.workspaceId;
    if (!workspaceId) return { units: [] };
    const rows = await db
      .select({ id: units.id, label: units.label, propertyName: properties.name })
      .from(units)
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .where(and(eq(properties.workspaceId, workspaceId), eq(units.status, "occupied")))
      .orderBy(properties.name, units.label);
      return { units: rows };
    },
  );
}

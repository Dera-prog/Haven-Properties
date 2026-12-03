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
  workspaces,
} from "../db/schema.js";
import { requireRole, requireUser } from "../lib/guards.js";
import { initials, todayISO } from "../lib/money.js";
import { pickCurrentCharge } from "../lib/rent.js";

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function pct(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

function daysBetween(startISO: string, endISO: string): number {
  return Math.round(
    (new Date(`${endISO}T00:00:00Z`).getTime() - new Date(`${startISO}T00:00:00Z`).getTime()) / 86_400_000,
  );
}

export async function portalRoutes(app: FastifyInstance) {
  app.get("/me/lease", { preHandler: requireUser }, async (request, reply) => {
    const user = request.user!;
    const [tenant] = await db
      .select()
      .from(tenants)
      .where(eq(tenants.userId, user.id))
      .limit(1);

    if (!tenant) {
      return reply.code(404).send({
        error: "no_lease",
        message: "No lease is linked to this account yet",
      });
    }

    const leaseRows = await db
      .select({ lease: leases, unit: units, property: properties })
      .from(leases)
      .innerJoin(units, eq(leases.unitId, units.id))
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .where(eq(leases.tenantId, tenant.id))
      .orderBy(desc(leases.startDate));

    if (leaseRows.length === 0) {
      return reply.code(404).send({
        error: "no_lease",
        message: "No lease is linked to this account yet",
      });
    }

    const active = leaseRows.find((row) => row.lease.status === "active") ?? null;
    const leaseIds = leaseRows.map((row) => row.lease.id);

    const chargeRows = await db
      .select()
      .from(charges)
      .where(inArray(charges.leaseId, leaseIds))
      .orderBy(asc(charges.dueDate));
    const paymentRows = await db
      .select()
      .from(payments)
      .where(inArray(payments.leaseId, leaseIds))
      .orderBy(desc(payments.paidAt));

    const paidByCharge = new Map<string, number>();
    for (const p of paymentRows) {
      if (p.chargeId)
        paidByCharge.set(p.chargeId, (paidByCharge.get(p.chargeId) ?? 0) + Number(p.amountKobo));
    }

    const today = todayISO();
    const activeCharges = active ? chargeRows.filter((c) => c.leaseId === active.lease.id) : [];
    const ledger = activeCharges.map((c) => {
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

    const current = active ? pickCurrentCharge(ledger, paidByCharge, today.slice(0, 7)) : null;

    const chargeById = new Map(chargeRows.map((c) => [c.id, c]));
    const leaseById = new Map(leaseRows.map((row) => [row.lease.id, row]));

    const lifetimePaidKobo = paymentRows.reduce((sum, p) => sum + Number(p.amountKobo), 0);
    const chargedKobo = chargeRows.reduce((sum, c) => sum + Number(c.amountKobo), 0);
    const settledKobo = chargeRows.reduce(
      (sum, c) => sum + Math.min(paidByCharge.get(c.id) ?? 0, Number(c.amountKobo)),
      0,
    );
    const timedPayments = paymentRows.filter((p) => p.chargeId && chargeById.has(p.chargeId));
    const onTimeCount = timedPayments.filter(
      (p) => p.paidAt.toISOString().slice(0, 10) <= chargeById.get(p.chargeId!)!.dueDate,
    ).length;

    let biggestPayment: { amountKobo: number; paidAt: string; reference: string } | null = null;
    for (const p of paymentRows) {
      const amountKobo = Number(p.amountKobo);
      if (!biggestPayment || amountKobo > biggestPayment.amountKobo) {
        biggestPayment = { amountKobo, paidAt: p.paidAt.toISOString(), reference: p.reference };
      }
    }

    const leaseStart = leaseRows[leaseRows.length - 1].lease.startDate;
    const now = new Date();
    const leaseStartDate = new Date(`${leaseStart}T00:00:00Z`);
    // Haven's rent track record starts in February of the lease year.
    const seasonStart = new Date(Date.UTC(leaseStartDate.getUTCFullYear(), 1, 1));
    const sinceDate = leaseStartDate > seasonStart ? leaseStartDate : seasonStart;
    const since = sinceDate.toISOString().slice(0, 10);
    const monthsActive = Math.max(
      1,
      (now.getUTCFullYear() - sinceDate.getUTCFullYear()) * 12 +
        (now.getUTCMonth() - sinceDate.getUTCMonth()) +
        1,
    );

    const monthly = Array.from({ length: monthsActive }, (_, index) => {
      const monthDate = new Date(Date.UTC(sinceDate.getUTCFullYear(), sinceDate.getUTCMonth() + index, 1));
      const month = monthKey(monthDate);
      const paymentsThisMonth = paymentRows.filter((p) => monthKey(p.paidAt) === month);
      return {
        month,
        label: monthDate.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
        collectedKobo: paymentsThisMonth.reduce((sum, p) => sum + Number(p.amountKobo), 0),
        chargedKobo: chargeRows
          .filter((c) => c.dueDate.slice(0, 7) === month)
          .reduce((sum, c) => sum + Number(c.amountKobo), 0),
        paymentCount: paymentsThisMonth.length,
      };
    });

    const managerRows = tenant.workspaceId
      ? await db
          .select({ name: users.name, phone: users.phone, email: users.email, role: users.role })
          .from(users)
          .where(
            and(eq(users.workspaceId, tenant.workspaceId), inArray(users.role, ["owner", "agent"])),
          )
          .orderBy(asc(users.createdAt))
      : [];
    const manager = managerRows.find((row) => row.role === "agent") ?? managerRows[0] ?? null;
    const [workspace] = tenant.workspaceId
      ? await db
          .select({ name: workspaces.name })
          .from(workspaces)
          .where(eq(workspaces.id, tenant.workspaceId))
          .limit(1)
      : [];

    const repairRows = await db
      .select()
      .from(maintenanceRequests)
      .where(eq(maintenanceRequests.reportedBy, user.id))
      .orderBy(desc(maintenanceRequests.createdAt));

    const [pending] = active
      ? await db
          .select({
            reference: paymentAttempts.reference,
            amountKobo: paymentAttempts.amountKobo,
            createdAt: paymentAttempts.createdAt,
          })
          .from(paymentAttempts)
          .where(
            and(
              eq(paymentAttempts.leaseId, active.lease.id),
              eq(paymentAttempts.status, "pending"),
              gte(paymentAttempts.createdAt, new Date(Date.now() - 30 * 60 * 1000)),
            ),
          )
          .orderBy(desc(paymentAttempts.createdAt))
          .limit(1)
      : [];

    let progressPct: number | null = null;
    let daysLeft: number | null = null;
    if (active) {
      const term = Math.max(daysBetween(active.lease.startDate, active.lease.endDate), 1);
      const elapsed = daysBetween(active.lease.startDate, today);
      progressPct = Math.min(100, Math.max(0, Math.round((elapsed / term) * 100)));
      daysLeft = Math.max(0, daysBetween(today, active.lease.endDate));
    }

    return {
      tenant: { ...tenant, initials: initials(tenant.name) },
      lease: active ? { ...active.lease, rentKobo: Number(active.lease.rentKobo) } : null,
      unit: active ? { ...active.unit, rentKobo: Number(active.unit.rentKobo) } : null,
      property: active?.property ?? null,
      manager: manager
        ? { ...manager, workspaceName: workspace?.name ?? null }
        : null,
      tenancy: {
        since,
        monthsActive,
        leaseCount: leaseRows.length,
        progressPct,
        daysLeft,
      },
      currentCharge: current ?? null,
      ledger,
      receipts: paymentRows.map((p) => {
        const meta = leaseById.get(p.leaseId);
        return {
          id: p.id,
          amountKobo: Number(p.amountKobo),
          method: p.method,
          paidAt: p.paidAt,
          reference: p.reference,
          propertyName: meta?.property.name ?? null,
          unitLabel: meta?.unit.label ?? null,
          chargeLabel: p.chargeId ? (chargeById.get(p.chargeId)?.label ?? null) : null,
        };
      }),
      repairs: repairRows,
      pendingPayment: pending ? { ...pending, amountKobo: Number(pending.amountKobo) } : null,
      history: {
        since,
        monthsActive,
        lifetimePaidKobo,
        paymentCount: paymentRows.length,
        chargedKobo,
        settledPct: pct(settledKobo, chargedKobo),
        onTimePct: timedPayments.length > 0 ? pct(onTimeCount, timedPayments.length) : null,
        biggestPayment,
        monthly,
      },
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

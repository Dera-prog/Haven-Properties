import type { FastifyInstance } from "fastify";
import { and, eq, gte, lt } from "drizzle-orm";
import { db } from "../db/index.js";
import { leases, payments, properties, tenants, units } from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { monthLabel } from "../lib/money.js";

const AGENT_FEE_RATE = 0.05;

export async function reportRoutes(app: FastifyInstance) {
  app.get("/reports", { preHandler: [requireUser, requireRole("owner", "agent")] }, async (request) => {
    const workspaceId = workspaceOf(request);
    const query = request.query as { month?: string };
    const now = new Date();
    const month = /^\d{4}-\d{2}$/.test(query.month ?? "")
      ? query.month!
      : `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const next = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1));

    const rows = await db
      .select({
        paymentId: payments.id,
        amountKobo: payments.amountKobo,
        paidAt: payments.paidAt,
        reference: payments.reference,
        method: payments.method,
        propertyId: properties.id,
        propertyName: properties.name,
        propertyAddress: properties.address,
        propertyCity: properties.city,
        propertyState: properties.state,
        unitLabel: units.label,
        tenantName: tenants.name,
      })
      .from(payments)
      .innerJoin(leases, eq(payments.leaseId, leases.id))
      .innerJoin(units, eq(leases.unitId, units.id))
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .innerJoin(tenants, eq(leases.tenantId, tenants.id))
      .where(and(eq(properties.workspaceId, workspaceId), gte(payments.paidAt, start), lt(payments.paidAt, next)));

    const propertyRows = await db.select().from(properties).where(eq(properties.workspaceId, workspaceId));

    const statements = propertyRows.map((property) => {
      const list = rows.filter((r) => r.propertyId === property.id);
      const collectedKobo = list.reduce((s, r) => s + Number(r.amountKobo), 0);
      const feeKobo = Math.round(collectedKobo * AGENT_FEE_RATE);
      return {
        propertyId: property.id,
        propertyName: property.name,
        propertyAddress: property.address,
        propertyCity: property.city,
        propertyState: property.state,
        collectedKobo,
        expensesKobo: 0,
        agentFeeKobo: feeKobo,
        netToOwnerKobo: collectedKobo - feeKobo,
        payments: list.map((r) => ({
          id: r.paymentId,
          amountKobo: Number(r.amountKobo),
          paidAt: r.paidAt,
          reference: r.reference,
          method: r.method,
          unitLabel: r.unitLabel,
          tenantName: r.tenantName,
        })),
      };
    });

    const totals = statements.reduce(
      (acc, s) => ({
        collectedKobo: acc.collectedKobo + s.collectedKobo,
        agentFeeKobo: acc.agentFeeKobo + s.agentFeeKobo,
        netToOwnerKobo: acc.netToOwnerKobo + s.netToOwnerKobo,
      }),
      { collectedKobo: 0, agentFeeKobo: 0, netToOwnerKobo: 0 },
    );

    return { month, monthLabel: monthLabel(`${month}-01`), statements, totals, agentFeeRate: AGENT_FEE_RATE };
  });

  app.get("/reports/:propertyId", { preHandler: [requireUser, requireRole("owner", "agent")] }, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { propertyId } = request.params as { propertyId: string };
    const query = request.query as { month?: string };
    const now = new Date();
    const month = /^\d{4}-\d{2}$/.test(query.month ?? "")
      ? query.month!
      : `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const next = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1));

    const [property] = await db
      .select()
      .from(properties)
      .where(and(eq(properties.id, propertyId), eq(properties.workspaceId, workspaceId)))
      .limit(1);
    if (!property) return reply.code(404).send({ error: "not_found", message: "Property not found" });

    const rows = await db
      .select({
        paymentId: payments.id,
        amountKobo: payments.amountKobo,
        paidAt: payments.paidAt,
        reference: payments.reference,
        method: payments.method,
        unitLabel: units.label,
        tenantName: tenants.name,
      })
      .from(payments)
      .innerJoin(leases, eq(payments.leaseId, leases.id))
      .innerJoin(units, eq(leases.unitId, units.id))
      .innerJoin(tenants, eq(leases.tenantId, tenants.id))
      .where(and(eq(units.propertyId, propertyId), gte(payments.paidAt, start), lt(payments.paidAt, next)));

    const collectedKobo = rows.reduce((s, r) => s + Number(r.amountKobo), 0);
    const feeKobo = Math.round(collectedKobo * AGENT_FEE_RATE);

    return {
      property,
      month,
      monthLabel: monthLabel(`${month}-01`),
      collectedKobo,
      expensesKobo: 0,
      agentFeeKobo: feeKobo,
      netToOwnerKobo: collectedKobo - feeKobo,
      payments: rows.map((r) => ({ ...r, amountKobo: Number(r.amountKobo) })),
    };
  });
}

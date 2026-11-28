import type { FastifyInstance } from "fastify";
import { and, eq, gte, lt } from "drizzle-orm";
import { db } from "../db/index.js";
import { leases, payments, properties, tenants, units } from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { monthLabel } from "../lib/money.js";

const AGENT_FEE_RATE = 0.05;
const AGENT_STATEMENT_LIMIT = 40;

export async function reportRoutes(app: FastifyInstance) {
  app.get("/reports", { preHandler: [requireUser, requireRole("owner", "agent")] }, async (request) => {
    const workspaceId = workspaceOf(request);
    const isAgent = request.user?.role === "agent";
    const now = new Date();

    if (isAgent) {
      const startYear = now.getUTCMonth() < 1 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
      const seasonStart = new Date(Date.UTC(startYear, 1, 1));
      const seasonEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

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
        .where(
          and(
            eq(properties.workspaceId, workspaceId),
            gte(payments.paidAt, seasonStart),
            lt(payments.paidAt, seasonEnd),
          ),
        );

      type AgentStatement = {
        statementId: string;
        propertyId: string;
        propertyName: string;
        propertyAddress: string;
        propertyCity: string;
        propertyState: string;
        month: string;
        monthLabel: string;
        collectedKobo: number;
        expensesKobo: number;
        agentFeeKobo: number;
        netToOwnerKobo: number;
        payments: {
          id: string;
          amountKobo: number;
          paidAt: Date;
          reference: string;
          method: string;
          unitLabel: string;
          tenantName: string;
        }[];
      };

      const groups = new Map<string, AgentStatement>();
      for (const row of rows) {
        const month = new Date(row.paidAt).toISOString().slice(0, 7);
        const key = `${row.propertyId}:${month}`;
        let statement = groups.get(key);
        if (!statement) {
          statement = {
            statementId: key,
            propertyId: row.propertyId,
            propertyName: row.propertyName,
            propertyAddress: row.propertyAddress,
            propertyCity: row.propertyCity,
            propertyState: row.propertyState,
            month,
            monthLabel: monthLabel(`${month}-01`),
            collectedKobo: 0,
            expensesKobo: 0,
            agentFeeKobo: 0,
            netToOwnerKobo: 0,
            payments: [],
          };
          groups.set(key, statement);
        }
        statement.collectedKobo += Number(row.amountKobo);
        statement.payments.push({
          id: row.paymentId,
          amountKobo: Number(row.amountKobo),
          paidAt: row.paidAt,
          reference: row.reference,
          method: row.method,
          unitLabel: row.unitLabel,
          tenantName: row.tenantName,
        });
      }

      const all = [...groups.values()].map((statement) => {
        const fee = Math.round(statement.collectedKobo * AGENT_FEE_RATE);
        return { ...statement, agentFeeKobo: fee, netToOwnerKobo: statement.collectedKobo - fee };
      });
      all.sort((a, b) => (a.month === b.month ? b.collectedKobo - a.collectedKobo : a.month < b.month ? 1 : -1));

      const totals = all.reduce(
        (acc, statement) => ({
          collectedKobo: acc.collectedKobo + statement.collectedKobo,
          agentFeeKobo: acc.agentFeeKobo + statement.agentFeeKobo,
          netToOwnerKobo: acc.netToOwnerKobo + statement.netToOwnerKobo,
        }),
        { collectedKobo: 0, agentFeeKobo: 0, netToOwnerKobo: 0 },
      );

      const startLabel = monthLabel(`${startYear}-02-01`).split(" ")[0];
      const endLabel = monthLabel(
        `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`,
      );
      const periodLabel = `${startLabel} – ${endLabel}`;
      const shown = all.slice(0, AGENT_STATEMENT_LIMIT);

      return {
        mode: "agent" as const,
        month: seasonStart.toISOString().slice(0, 7),
        monthLabel: periodLabel,
        periodLabel,
        agentFeeRate: AGENT_FEE_RATE,
        statementTotal: all.length,
        statementShown: shown.length,
        statements: shown,
        totals,
      };
    }

    const query = request.query as { month?: string };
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

    return {
      mode: "owner" as const,
      month,
      monthLabel: monthLabel(`${month}-01`),
      statements,
      totals,
      agentFeeRate: AGENT_FEE_RATE,
    };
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

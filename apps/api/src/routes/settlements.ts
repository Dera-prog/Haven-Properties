import type { FastifyInstance } from "fastify";
import { and, eq, lt } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { landlordPayouts, leases, payments, properties, units } from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { AGENT_FEE_RATE, monthLabel } from "../lib/money.js";

export function landlordKeyOf(name: string | null | undefined): string {
  const normalized = (name ?? "").trim().replace(/\s+/g, " ").toLowerCase();
  return normalized || "unassigned";
}

type LandlordMonth = {
  collectedKobo: number;
  properties: Map<string, { id: string; name: string; city: string; collectedKobo: number }>;
};

type LandlordMeta = { name: string; phone: string | null };

async function loadMonthData(workspaceId: string, month: string) {
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1));

  const propertyRows = await db
    .select({
      id: properties.id,
      name: properties.name,
      city: properties.city,
      landlordName: properties.landlordName,
      landlordPhone: properties.landlordPhone,
    })
    .from(properties)
    .where(eq(properties.workspaceId, workspaceId));

  const landlords = new Map<string, LandlordMeta>();
  for (const property of propertyRows) {
    const key = landlordKeyOf(property.landlordName);
    const existing = landlords.get(key);
    if (!existing) {
      landlords.set(key, {
        name: property.landlordName?.trim() || "Unassigned landlord",
        phone: property.landlordPhone,
      });
    } else if (!existing.phone && property.landlordPhone) {
      existing.phone = property.landlordPhone;
    }
  }

  const rows = await db
    .select({
      paymentId: payments.id,
      amountKobo: payments.amountKobo,
      paidAt: payments.paidAt,
      propertyId: properties.id,
      propertyName: properties.name,
      propertyCity: properties.city,
      landlordName: properties.landlordName,
    })
    .from(payments)
    .innerJoin(leases, eq(payments.leaseId, leases.id))
    .innerJoin(units, eq(leases.unitId, units.id))
    .innerJoin(properties, eq(units.propertyId, properties.id))
    .where(and(eq(properties.workspaceId, workspaceId), lt(payments.paidAt, end)));

  const months = new Map<string, Map<string, LandlordMonth>>();
  for (const row of rows) {
    const paidAt = new Date(row.paidAt);
    const key = landlordKeyOf(row.landlordName);
    const monthKey = paidAt.toISOString().slice(0, 7);
    let byLandlord = months.get(monthKey);
    if (!byLandlord) {
      byLandlord = new Map();
      months.set(monthKey, byLandlord);
    }
    let bucket = byLandlord.get(key);
    if (!bucket) {
      bucket = { collectedKobo: 0, properties: new Map() };
      byLandlord.set(key, bucket);
    }
    const amount = Number(row.amountKobo);
    bucket.collectedKobo += amount;
    const property = bucket.properties.get(row.propertyId);
    if (property) {
      property.collectedKobo += amount;
    } else {
      bucket.properties.set(row.propertyId, {
        id: row.propertyId,
        name: row.propertyName,
        city: row.propertyCity,
        collectedKobo: amount,
      });
    }
  }

  // Earlier months are needed to work out what is still owed to each landlord.
  const earlierMonths = new Map<string, Map<string, number>>();
  for (const [monthKey, byLandlord] of months) {
    if (monthKey >= month) continue;
    const collected = new Map<string, number>();
    for (const [key, bucket] of byLandlord) collected.set(key, bucket.collectedKobo);
    earlierMonths.set(monthKey, collected);
  }

  const payouts = await db
    .select()
    .from(landlordPayouts)
    .where(and(eq(landlordPayouts.workspaceId, workspaceId), lt(landlordPayouts.month, nextMonth(month))));

  const payoutsByMonth = new Map<string, Map<string, (typeof payouts)[number]>>();
  for (const payout of payouts) {
    let byLandlord = payoutsByMonth.get(payout.month);
    if (!byLandlord) {
      byLandlord = new Map();
      payoutsByMonth.set(payout.month, byLandlord);
    }
    byLandlord.set(payout.landlordKey, payout);
  }

  return { landlords, months, earlierMonths, payoutsByMonth };
}

function nextMonth(month: string): string {
  const year = Number(month.slice(0, 4));
  const zeroBased = Number(month.slice(5, 7));
  const next = new Date(Date.UTC(year, zeroBased, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}

function feeFor(collectedKobo: number): number {
  return Math.round(collectedKobo * AGENT_FEE_RATE);
}

export async function settlementRoutes(app: FastifyInstance) {
  app.get("/settlements", { preHandler: [requireUser, requireRole("owner", "agent")] }, async (request) => {
    const workspaceId = workspaceOf(request);
    const query = request.query as { month?: string };
    const now = new Date();
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(query.month ?? "")
      ? query.month!
      : `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

    const { landlords, months, earlierMonths, payoutsByMonth } = await loadMonthData(workspaceId, month);
    const thisMonth = months.get(month) ?? new Map<string, LandlordMonth>();
    const monthPayouts = payoutsByMonth.get(month);

    const keys = new Set<string>(thisMonth.keys());
    if (monthPayouts) for (const key of monthPayouts.keys()) keys.add(key);

    const carryover = new Map<string, number>();
    for (const [monthKey, collected] of earlierMonths) {
      const paid = payoutsByMonth.get(monthKey);
      for (const [key, collectedKobo] of collected) {
        const net = collectedKobo - feeFor(collectedKobo);
        const settled = paid?.get(key)?.amountKobo ?? 0;
        const owed = Math.max(0, net - Number(settled));
        if (owed > 0) carryover.set(key, (carryover.get(key) ?? 0) + owed);
      }
    }
    for (const key of carryover.keys()) keys.add(key);

    const rows = [...keys].map((key) => {
      const bucket = thisMonth.get(key);
      const collectedKobo = bucket?.collectedKobo ?? 0;
      const feeKobo = feeFor(collectedKobo);
      const netKobo = collectedKobo - feeKobo;
      const payout = monthPayouts?.get(key) ?? null;
      const paidKobo = payout ? Number(payout.amountKobo) : 0;
      const balanceKobo = Math.max(0, netKobo - paidKobo);
      const carryoverKobo = carryover.get(key) ?? 0;
      const meta = landlords.get(key);
      return {
        key,
        name: meta?.name ?? payout?.landlordName ?? "Unassigned landlord",
        phone: meta?.phone ?? null,
        collectedKobo,
        feeKobo,
        netKobo,
        paidKobo,
        balanceKobo,
        carryoverKobo,
        totalOwedKobo: balanceKobo + carryoverKobo,
        properties: [...(bucket?.properties.values() ?? [])].sort((a, b) => b.collectedKobo - a.collectedKobo),
        payout: payout
          ? {
              id: payout.id,
              amountKobo: Number(payout.amountKobo),
              method: payout.method,
              reference: payout.reference,
              note: payout.note,
              paidAt: payout.paidAt,
            }
          : null,
      };
    });

    rows.sort((a, b) => b.totalOwedKobo - a.totalOwedKobo || a.name.localeCompare(b.name));

    const totals = rows.reduce(
      (acc, row) => ({
        collectedKobo: acc.collectedKobo + row.collectedKobo,
        feeKobo: acc.feeKobo + row.feeKobo,
        netKobo: acc.netKobo + row.netKobo,
        paidKobo: acc.paidKobo + row.paidKobo,
        pendingKobo: acc.pendingKobo + row.balanceKobo,
        carryoverKobo: acc.carryoverKobo + row.carryoverKobo,
      }),
      { collectedKobo: 0, feeKobo: 0, netKobo: 0, paidKobo: 0, pendingKobo: 0, carryoverKobo: 0 },
    );

    return {
      month,
      monthLabel: monthLabel(`${month}-01`),
      agentFeeRate: AGENT_FEE_RATE,
      totals,
      landlords: rows,
    };
  });

  const payoutSchema = z.object({
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Pick a month"),
    landlordKey: z.string().min(1, "Pick a landlord"),
    amountKobo: z.number().int().positive().optional(),
    method: z.enum(["transfer", "cash", "card"]).default("transfer"),
    reference: z.string().trim().max(60).optional(),
    note: z.string().trim().max(200).optional(),
    paidAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  });

  app.post(
    "/settlements/payouts",
    { preHandler: [requireUser, requireRole("owner")] },
    async (request, reply) => {
      const workspaceId = workspaceOf(request);
      const body = payoutSchema.parse(request.body);
      const { landlords, months } = await loadMonthData(workspaceId, body.month);
      const bucket = months.get(body.month)?.get(body.landlordKey);

      if (!bucket || bucket.collectedKobo <= 0) {
        return reply
          .code(400)
          .send({ error: "no_rent", message: "No rent was collected for this landlord in that month" });
      }

      const netKobo = bucket.collectedKobo - feeFor(bucket.collectedKobo);
      const amountKobo = body.amountKobo ?? netKobo;
      if (amountKobo > netKobo) {
        return reply
          .code(400)
          .send({ error: "amount_too_high", message: "The payout cannot be more than the landlord's net rent" });
      }

      const meta = landlords.get(body.landlordKey);
      const paidAt = body.paidAt ? new Date(`${body.paidAt}T12:00:00.000Z`) : new Date();

      const [payout] = await db
        .insert(landlordPayouts)
        .values({
          workspaceId,
          landlordKey: body.landlordKey,
          landlordName: meta?.name ?? "Unassigned landlord",
          month: body.month,
          amountKobo,
          method: body.method,
          reference: body.reference?.trim() || null,
          note: body.note?.trim() || null,
          recordedBy: request.user!.id,
          paidAt,
        })
        .onConflictDoUpdate({
          target: [landlordPayouts.workspaceId, landlordPayouts.landlordKey, landlordPayouts.month],
          set: {
            amountKobo,
            method: body.method,
            reference: body.reference?.trim() || null,
            note: body.note?.trim() || null,
            recordedBy: request.user!.id,
            paidAt,
          },
        })
        .returning();

      return { payout };
    },
  );

  app.delete(
    "/settlements/payouts/:id",
    { preHandler: [requireUser, requireRole("owner")] },
    async (request, reply) => {
      const workspaceId = workspaceOf(request);
      const { id } = request.params as { id: string };
      const deleted = await db
        .delete(landlordPayouts)
        .where(and(eq(landlordPayouts.id, id), eq(landlordPayouts.workspaceId, workspaceId)))
        .returning({ id: landlordPayouts.id });
      if (deleted.length === 0) {
        return reply.code(404).send({ error: "not_found", message: "Payout not found" });
      }
      return { ok: true };
    },
  );
}

import type { FastifyInstance } from "fastify";
import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { activity, charges, leases, payments, properties, tenants, units } from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { receiptReference, todayISO } from "../lib/money.js";

const paymentSchema = z.object({
  leaseId: z.string().uuid(),
  amountKobo: z.number().int().positive("Enter an amount"),
  method: z.enum(["transfer", "cash", "card"]).default("transfer"),
  paidAt: z.string().optional(),
  note: z.string().max(500).optional(),
});

const receiptSelect = {
  id: payments.id,
  amountKobo: payments.amountKobo,
  method: payments.method,
  paidAt: payments.paidAt,
  reference: payments.reference,
  note: payments.note,
  chargeId: payments.chargeId,
  chargeLabel: charges.label,
  chargeDueDate: charges.dueDate,
  tenantName: tenants.name,
  tenantPhone: tenants.phone,
  unitLabel: units.label,
  propertyName: properties.name,
  propertyAddress: properties.address,
  propertyCity: properties.city,
  propertyState: properties.state,
  virtualAccountNumber: leases.virtualAccountNumber,
  virtualBank: leases.virtualBank,
  rentKobo: leases.rentKobo,
  frequency: leases.frequency,
};

function shapeReceipt<T extends { amountKobo: unknown; rentKobo?: unknown }>(row: T) {
  return {
    ...row,
    amountKobo: Number(row.amountKobo),
    rentKobo: row.rentKobo === null || row.rentKobo === undefined ? null : Number(row.rentKobo),
  };
}

export async function paymentRoutes(app: FastifyInstance) {
  const managers = { preHandler: [requireUser, requireRole("owner", "agent")] };

  app.get("/payments", managers, async (request) => {
    const workspaceId = workspaceOf(request);
    const { month } = request.query as { month?: string };
    const filters = [eq(properties.workspaceId, workspaceId)];
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const start = `${month}-01T00:00:00.000Z`;
      const next = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1));
      filters.push(gte(payments.paidAt, new Date(start)));
      filters.push(lt(payments.paidAt, next));
    } else {
      const start = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
      filters.push(gte(payments.paidAt, start));
    }

    const rows = await db
      .select(receiptSelect)
      .from(payments)
      .innerJoin(leases, eq(payments.leaseId, leases.id))
      .innerJoin(units, eq(leases.unitId, units.id))
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .innerJoin(tenants, eq(leases.tenantId, tenants.id))
      .leftJoin(charges, eq(payments.chargeId, charges.id))
      .where(and(...filters))
      .orderBy(desc(payments.paidAt))
      .limit(200);

    const shaped = rows.map(shapeReceipt);
    return {
      payments: shaped,
      totals: {
        count: shaped.length,
        amountKobo: shaped.reduce((s, p) => s + p.amountKobo, 0),
        transferKobo: shaped.filter((p) => p.method === "transfer").reduce((s, p) => s + p.amountKobo, 0),
        cashKobo: shaped.filter((p) => p.method === "cash").reduce((s, p) => s + p.amountKobo, 0),
        cardKobo: shaped.filter((p) => p.method === "card").reduce((s, p) => s + p.amountKobo, 0),
      },
    };
  });

  app.get("/payments/:id", managers, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const [row] = await db
      .select(receiptSelect)
      .from(payments)
      .innerJoin(leases, eq(payments.leaseId, leases.id))
      .innerJoin(units, eq(leases.unitId, units.id))
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .innerJoin(tenants, eq(leases.tenantId, tenants.id))
      .leftJoin(charges, eq(payments.chargeId, charges.id))
      .where(and(eq(payments.id, id), eq(properties.workspaceId, workspaceId)))
      .limit(1);
    if (!row) return reply.code(404).send({ error: "not_found", message: "Receipt not found" });
    return { receipt: shapeReceipt(row) };
  });

  app.get("/public/receipts/:reference", async (request, reply) => {
    const { reference } = request.params as { reference: string };
    const [row] = await db
      .select(receiptSelect)
      .from(payments)
      .innerJoin(leases, eq(payments.leaseId, leases.id))
      .innerJoin(units, eq(leases.unitId, units.id))
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .innerJoin(tenants, eq(leases.tenantId, tenants.id))
      .leftJoin(charges, eq(payments.chargeId, charges.id))
      .where(eq(payments.reference, reference))
      .limit(1);
    if (!row) return reply.code(404).send({ error: "not_found", message: "No receipt matches that reference" });
    return { receipt: shapeReceipt(row), verified: true };
  });

  app.post(
    "/payments",
    { preHandler: [requireUser, requireRole("owner", "agent")] },
    async (request, reply) => {
      const workspaceId = workspaceOf(request);
      const body = paymentSchema.parse(request.body);

      const result = await db.transaction(async (tx) => {
        const [lease] = await tx
          .select({
            leaseId: leases.id,
            unitId: leases.unitId,
            tenantName: tenants.name,
            unitLabel: units.label,
            propertyName: properties.name,
          })
          .from(leases)
          .innerJoin(units, eq(leases.unitId, units.id))
          .innerJoin(properties, eq(units.propertyId, properties.id))
          .innerJoin(tenants, eq(leases.tenantId, tenants.id))
          .where(and(eq(leases.id, body.leaseId), eq(properties.workspaceId, workspaceId)))
          .limit(1);
        if (!lease) return null;

        const chargeRows = await tx
          .select()
          .from(charges)
          .where(eq(charges.leaseId, body.leaseId))
          .orderBy(charges.dueDate);
        const paidRows = await tx
          .select({ chargeId: payments.chargeId, total: sql<string>`sum(${payments.amountKobo})` })
          .from(payments)
          .where(eq(payments.leaseId, body.leaseId))
          .groupBy(payments.chargeId);
        const paidByCharge = new Map(paidRows.map((r) => [r.chargeId, Number(r.total)]));

        const paidAt = body.paidAt ? new Date(body.paidAt) : new Date();
        let remaining = body.amountKobo;
        const created: { id: string; reference: string; amountKobo: number }[] = [];

        for (const charge of chargeRows) {
          if (remaining <= 0) break;
          const balance = Number(charge.amountKobo) - (paidByCharge.get(charge.id) ?? 0);
          if (balance <= 0) continue;
          const portion = Math.min(balance, remaining);
          const [inserted] = await tx
            .insert(payments)
            .values({
              chargeId: charge.id,
              leaseId: body.leaseId,
              amountKobo: portion,
              method: body.method,
              paidAt,
              reference: receiptReference(),
              note: body.note,
              recordedBy: request.user!.id,
            })
            .returning({ id: payments.id, reference: payments.reference, amountKobo: payments.amountKobo });
          created.push({ ...inserted, amountKobo: Number(inserted.amountKobo) });
          remaining -= portion;
        }

        if (remaining > 0) {
          const [inserted] = await tx
            .insert(payments)
            .values({
              leaseId: body.leaseId,
              amountKobo: remaining,
              method: body.method,
              paidAt,
              reference: receiptReference(),
              note: body.note ? `${body.note} (credit)` : "Credit balance",
              recordedBy: request.user!.id,
            })
            .returning({ id: payments.id, reference: payments.reference, amountKobo: payments.amountKobo });
          created.push({ ...inserted, amountKobo: Number(inserted.amountKobo) });
        }

        await tx.insert(activity).values({
          workspaceId,
          type: "payment",
          title: "Payment received",
          subtitle: `${lease.tenantName} · ${lease.unitLabel}, ${lease.propertyName}`,
        });

        return created;
      });

      if (!result) return reply.code(404).send({ error: "not_found", message: "Lease not found" });
      return reply.code(201).send({ payments: result, today: todayISO() });
    },
  );

  app.post("/reminders", managers, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const body = z.object({ leaseId: z.string().uuid() }).parse(request.body);
    const [lease] = await db
      .select({
        tenantName: tenants.name,
        tenantPhone: tenants.phone,
        unitLabel: units.label,
        propertyName: properties.name,
      })
      .from(leases)
      .innerJoin(units, eq(leases.unitId, units.id))
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .innerJoin(tenants, eq(leases.tenantId, tenants.id))
      .where(and(eq(leases.id, body.leaseId), eq(properties.workspaceId, workspaceId)))
      .limit(1);
    if (!lease) return reply.code(404).send({ error: "not_found", message: "Lease not found" });

    await db.insert(activity).values({
      workspaceId,
      type: "reminder",
      title: "Reminder prepared",
      subtitle: `${lease.tenantName} · ${lease.unitLabel}, ${lease.propertyName}`,
    });

    return {
      ok: true,
      tenantPhone: lease.tenantPhone,
      channels: {
        whatsapp: Boolean(process.env.WHATSAPP_TOKEN),
        sms: Boolean(process.env.TERMII_API_KEY),
      },
    };
  });

  app.post(
    "/checkout",
    { preHandler: [requireUser, requireRole("tenant")] },
    async (request, reply) => {
      const secret = process.env.PAYSTACK_SECRET_KEY;
      if (!secret) {
        return reply.send({
          enabled: false,
          reason: "Card checkout is not connected. Pay by transfer and your manager will record the receipt.",
        });
      }
      const body = z.object({ leaseId: z.string().uuid() }).parse(request.body);
      const chargeRows = await db
        .select({
          tenantEmail: tenants.email,
          amountKobo: charges.amountKobo,
          chargeId: charges.id,
        })
        .from(leases)
        .innerJoin(tenants, eq(leases.tenantId, tenants.id))
        .innerJoin(charges, eq(charges.leaseId, leases.id))
        .where(and(eq(leases.id, body.leaseId), eq(tenants.userId, request.user!.id)))
        .orderBy(charges.dueDate);
      if (!chargeRows.length || !chargeRows[0].tenantEmail) {
        return reply.code(400).send({ error: "no_email", message: "Add an email to your account to pay by card" });
      }
      const paidRows = await db
        .select({ chargeId: payments.chargeId, total: sql<string>`sum(${payments.amountKobo})` })
        .from(payments)
        .where(eq(payments.leaseId, body.leaseId))
        .groupBy(payments.chargeId);
      const paidByCharge = new Map(paidRows.map((r) => [r.chargeId, Number(r.total)]));
      const target = chargeRows.find(
        (c) => Number(c.amountKobo) - (paidByCharge.get(c.chargeId) ?? 0) > 0,
      );
      if (!target) {
        return reply.code(409).send({ error: "no_balance", message: "You have no outstanding rent to pay right now" });
      }
      const outstandingKobo = Number(target.amountKobo) - (paidByCharge.get(target.chargeId) ?? 0);
      const reference = `HVN-CHK-${Date.now()}`;
      const response = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: chargeRows[0].tenantEmail,
          amount: outstandingKobo,
          reference,
          metadata: { leaseId: body.leaseId, chargeId: target.chargeId },
        }),
      });
      const payload = (await response.json()) as { status?: boolean; data?: { authorization_url?: string }; message?: string };
      if (!response.ok || !payload.data?.authorization_url) {
        return reply.code(502).send({ error: "paystack_error", message: payload.message ?? "Could not start checkout" });
      }
      return { enabled: true, authorizationUrl: payload.data.authorization_url, reference };
    },
  );
}

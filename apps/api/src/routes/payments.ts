import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { activity, charges, leases, paymentAttempts, payments, properties, tenants, units } from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { todayISO } from "../lib/money.js";
import { recordLeasePayment } from "../lib/payments.js";
import { paystackInitialize, paystackVerify, verifyPaystackSignature } from "../lib/paystack.js";
import { SUBSCRIPTION_REFERENCE_PREFIX, activateSubscription } from "../lib/subscriptions.js";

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

function allowedOrigin(origin: string): boolean {
  const configured = (process.env.WEB_ORIGIN ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  return (
    configured.includes(origin) ||
    /\.vercel\.app$/.test(origin) ||
    /^http:\/\/localhost:\d+$/.test(origin)
  );
}

type ConfirmResult =
  | { status: "paid"; payments: { id: string; reference: string; amountKobo: number }[] }
  | { status: "duplicate" }
  | { status: "unknown" }
  | { status: "amount_mismatch" };

async function confirmPaystackPayment(
  reference: string,
  info: { amountKobo: number; channel: string | null },
): Promise<ConfirmResult> {
  return db.transaction(async (tx) => {
    const [attempt] = await tx
      .select()
      .from(paymentAttempts)
      .where(eq(paymentAttempts.reference, reference))
      .for("update")
      .limit(1);
    if (!attempt) return { status: "unknown" };
    if (attempt.status === "paid") return { status: "duplicate" };
    if (Number(attempt.amountKobo) !== info.amountKobo) {
      await tx.update(paymentAttempts).set({ status: "failed" }).where(eq(paymentAttempts.id, attempt.id));
      return { status: "amount_mismatch" };
    }

    const [lease] = await tx
      .select({
        workspaceId: properties.workspaceId,
        tenantName: tenants.name,
        unitLabel: units.label,
        propertyName: properties.name,
      })
      .from(leases)
      .innerJoin(units, eq(leases.unitId, units.id))
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .innerJoin(tenants, eq(leases.tenantId, tenants.id))
      .where(eq(leases.id, attempt.leaseId))
      .limit(1);
    if (!lease) return { status: "unknown" };

    const method = info.channel === "card" ? "card" : "transfer";
    const created = await recordLeasePayment(tx, {
      leaseId: attempt.leaseId,
      amountKobo: info.amountKobo,
      method,
      paidAt: new Date(),
      note: `Paystack ${reference}`,
      recordedBy: null,
    });

    await tx
      .update(paymentAttempts)
      .set({ status: "paid", paidAt: new Date(), channel: info.channel ?? method })
      .where(eq(paymentAttempts.id, attempt.id));
    await tx.insert(activity).values({
      workspaceId: lease.workspaceId,
      type: "payment",
      title: "Payment received",
      subtitle: `${lease.tenantName} · ${lease.unitLabel}, ${lease.propertyName}`,
    });

    return { status: "paid", payments: created };
  });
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

  app.get("/payments/:id", { preHandler: [requireUser] }, async (request, reply) => {
    const user = request.user!;
    const { id } = request.params as { id: string };
    const filters = [eq(payments.id, id)];
    if (user.role === "tenant") {
      filters.push(eq(tenants.userId, user.id));
    } else if (user.role === "owner" || user.role === "agent") {
      filters.push(eq(properties.workspaceId, workspaceOf(request)));
    } else {
      return reply.code(403).send({ error: "forbidden", message: "You do not have access to this receipt" });
    }

    const [row] = await db
      .select(receiptSelect)
      .from(payments)
      .innerJoin(leases, eq(payments.leaseId, leases.id))
      .innerJoin(units, eq(leases.unitId, units.id))
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .innerJoin(tenants, eq(leases.tenantId, tenants.id))
      .leftJoin(charges, eq(payments.chargeId, charges.id))
      .where(and(...filters))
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

        const paidAt = body.paidAt ? new Date(body.paidAt) : new Date();
        const created = await recordLeasePayment(tx, {
          leaseId: body.leaseId,
          amountKobo: body.amountKobo,
          method: body.method,
          paidAt,
          note: body.note ?? null,
          recordedBy: request.user!.id,
        });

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

  app.post(
    "/checkout",
    { preHandler: [requireUser, requireRole("tenant")] },
    async (request, reply) => {
      const secret = process.env.PAYSTACK_SECRET_KEY;
      if (!secret) {
        return reply.send({
          enabled: false,
          reason: "Online payment is not connected yet. Pay by transfer and your manager will record the receipt.",
        });
      }
      const body = z.object({ leaseId: z.string().uuid() }).parse(request.body);

      const [lease] = await db
        .select({ tenantEmail: tenants.email })
        .from(leases)
        .innerJoin(tenants, eq(leases.tenantId, tenants.id))
        .where(
          and(
            eq(leases.id, body.leaseId),
            eq(tenants.userId, request.user!.id),
            eq(leases.status, "active"),
          ),
        )
        .limit(1);
      if (!lease) {
        return reply.code(404).send({ error: "not_found", message: "No active lease matches this account" });
      }
      if (!lease.tenantEmail) {
        return reply.code(400).send({ error: "no_email", message: "Add an email to your account to pay online" });
      }

      const chargeRows = await db
        .select({ id: charges.id, amountKobo: charges.amountKobo })
        .from(charges)
        .where(eq(charges.leaseId, body.leaseId))
        .orderBy(charges.dueDate);
      const paidRows = await db
        .select({ chargeId: payments.chargeId, total: sql<string>`sum(${payments.amountKobo})` })
        .from(payments)
        .where(eq(payments.leaseId, body.leaseId))
        .groupBy(payments.chargeId);
      const paidByCharge = new Map(paidRows.map((r) => [r.chargeId, Number(r.total)]));
      const target = chargeRows.find(
        (c) => Number(c.amountKobo) - (paidByCharge.get(c.id) ?? 0) > 0,
      );
      if (!target) {
        return reply.code(409).send({ error: "no_balance", message: "You have no outstanding rent to pay right now" });
      }
      const outstandingKobo = Number(target.amountKobo) - (paidByCharge.get(target.id) ?? 0);

      const reference = `HVN-${randomUUID()}`;
      const [attempt] = await db
        .insert(paymentAttempts)
        .values({
          leaseId: body.leaseId,
          chargeId: target.id,
          reference,
          amountKobo: outstandingKobo,
          status: "pending",
        })
        .returning({ id: paymentAttempts.id });

      const originHeader = request.headers.origin;
      const origin =
        originHeader && allowedOrigin(originHeader)
          ? originHeader
          : (process.env.WEB_ORIGIN ?? "http://localhost:5173").split(",")[0].trim();

      const result = await paystackInitialize({
        secret,
        email: lease.tenantEmail,
        amountKobo: outstandingKobo,
        reference,
        callbackUrl: `${origin}/portal`,
        metadata: { leaseId: body.leaseId, chargeId: target.id, purpose: "rent" },
      });
      if ("error" in result) {
        await db.update(paymentAttempts).set({ status: "failed" }).where(eq(paymentAttempts.id, attempt.id));
        return reply.code(502).send({ error: "paystack_error", message: result.error });
      }
      return { enabled: true, authorizationUrl: result.authorizationUrl, reference, amountKobo: outstandingKobo };
    },
  );

  app.get(
    "/checkout/verify",
    { preHandler: [requireUser, requireRole("tenant")] },
    async (request, reply) => {
      const { reference } = z.object({ reference: z.string().min(3) }).parse(request.query);
      const [attempt] = await db
        .select({ id: paymentAttempts.id, status: paymentAttempts.status })
        .from(paymentAttempts)
        .innerJoin(leases, eq(paymentAttempts.leaseId, leases.id))
        .innerJoin(tenants, eq(leases.tenantId, tenants.id))
        .where(and(eq(paymentAttempts.reference, reference), eq(tenants.userId, request.user!.id)))
        .limit(1);
      if (!attempt) return reply.code(404).send({ error: "not_found", message: "Payment not found" });
      if (attempt.status === "paid") return { status: "paid" };
      if (attempt.status === "failed") return { status: "failed" };

      const secret = process.env.PAYSTACK_SECRET_KEY;
      if (!secret) return { status: "pending" };
      const payload = await paystackVerify(secret, reference);
      const data = payload?.data;
      if (data?.status !== "success") return { status: "pending" };

      const result = await confirmPaystackPayment(reference, {
        amountKobo: Number(data.amount ?? 0),
        channel: data.channel ?? null,
      });
      return { status: result.status === "paid" || result.status === "duplicate" ? "paid" : "failed" };
    },
  );

  app.post("/webhooks/paystack", async (request, reply) => {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      return reply.code(503).send({ error: "not_configured", message: "Paystack webhook is not configured" });
    }
    const signature = request.headers["x-paystack-signature"];
    if (!verifyPaystackSignature(request.rawBody, typeof signature === "string" ? signature : undefined, secret)) {
      return reply.code(401).send({ error: "invalid_signature", message: "Invalid signature" });
    }

    const payload = request.body as {
      event?: string;
      data?: { reference?: string; amount?: number; status?: string; channel?: string };
    } | null;
    if (payload?.event === "charge.success" && payload.data?.reference && payload.data.status === "success") {
      const info = {
        amountKobo: Number(payload.data.amount ?? 0),
        channel: payload.data.channel ?? null,
      };
      if (payload.data.reference.startsWith(SUBSCRIPTION_REFERENCE_PREFIX)) {
        await activateSubscription(payload.data.reference, info);
      } else {
        await confirmPaystackPayment(payload.data.reference, info);
      }
    }
    return { received: true };
  });
}

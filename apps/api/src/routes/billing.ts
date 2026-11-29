import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { subscriptionPayments, workspaces } from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { paystackInitialize, paystackVerify } from "../lib/paystack.js";
import {
  PLAN_PRICES_KOBO,
  PLAN_PERIOD_DAYS,
  SUBSCRIPTION_REFERENCE_PREFIX,
  activateSubscription,
  activeSubscription,
  planLabel,
} from "../lib/subscriptions.js";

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

export async function billingRoutes(app: FastifyInstance) {
  const owners = { preHandler: [requireUser, requireRole("owner")] };

  app.get("/billing", owners, async (request) => {
    const workspaceId = workspaceOf(request);
    const [workspace] = await db
      .select({ name: workspaces.name })
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId))
      .limit(1);
    const active = await activeSubscription(workspaceId);
    const recent = await db
      .select({
        plan: subscriptionPayments.plan,
        reference: subscriptionPayments.reference,
        amountKobo: subscriptionPayments.amountKobo,
        status: subscriptionPayments.status,
        channel: subscriptionPayments.channel,
        periodStart: subscriptionPayments.periodStart,
        periodEnd: subscriptionPayments.periodEnd,
        paidAt: subscriptionPayments.paidAt,
        createdAt: subscriptionPayments.createdAt,
      })
      .from(subscriptionPayments)
      .where(eq(subscriptionPayments.workspaceId, workspaceId))
      .orderBy(desc(subscriptionPayments.createdAt))
      .limit(6);

    return {
      workspaceName: workspace?.name ?? null,
      paystack: Boolean(process.env.PAYSTACK_SECRET_KEY),
      activePlan: active ? planLabel(active.plan) : "Starter",
      activePlanKey: active?.plan ?? "starter",
      periodStart: active?.periodStart ?? null,
      periodEnd: active?.periodEnd ?? null,
      periodDays: PLAN_PERIOD_DAYS,
      prices: PLAN_PRICES_KOBO,
      payments: recent.map((row) => ({
        ...row,
        planLabel: planLabel(row.plan),
        amountKobo: Number(row.amountKobo),
      })),
    };
  });

  app.post("/billing/checkout", owners, async (request, reply) => {
    const body = z.object({ plan: z.enum(["growth", "portfolio"]) }).parse(request.body);
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      return reply.code(503).send({
        error: "not_configured",
        message: "Online subscription payment is not switched on yet. Contact support@haven.ng to pay by transfer.",
      });
    }

    const workspaceId = workspaceOf(request);
    const amountKobo = PLAN_PRICES_KOBO[body.plan];
    const reference = `${SUBSCRIPTION_REFERENCE_PREFIX}${randomUUID()}`;
    const [attempt] = await db
      .insert(subscriptionPayments)
      .values({
        workspaceId,
        plan: body.plan,
        reference,
        amountKobo,
        status: "pending",
      })
      .returning({ id: subscriptionPayments.id });

    const originHeader = request.headers.origin;
    const origin =
      originHeader && allowedOrigin(originHeader)
        ? originHeader
        : (process.env.WEB_ORIGIN ?? "http://localhost:5173").split(",")[0].trim();

    const result = await paystackInitialize({
      secret,
      email: request.user!.email,
      amountKobo,
      reference,
      channels: ["card", "bank_transfer"],
      callbackUrl: `${origin}/billing/return?reference=${reference}`,
      metadata: { purpose: "subscription", workspaceId, plan: body.plan },
    });
    if ("error" in result) {
      await db
        .update(subscriptionPayments)
        .set({ status: "failed" })
        .where(eq(subscriptionPayments.id, attempt.id));
      return reply.code(502).send({ error: "paystack_error", message: result.error });
    }

    return { authorizationUrl: result.authorizationUrl, reference, amountKobo };
  });

  app.get("/billing/verify", owners, async (request, reply) => {
    const { reference } = z.object({ reference: z.string().min(3) }).parse(request.query);
    const workspaceId = workspaceOf(request);
    const [payment] = await db
      .select()
      .from(subscriptionPayments)
      .where(
        and(
          eq(subscriptionPayments.reference, reference),
          eq(subscriptionPayments.workspaceId, workspaceId),
        ),
      )
      .limit(1);
    if (!payment) {
      return reply.code(404).send({ error: "not_found", message: "Subscription payment not found" });
    }
    if (payment.status === "paid") {
      return {
        status: "paid",
        plan: planLabel(payment.plan),
        planKey: payment.plan,
        periodEnd: payment.periodEnd,
      };
    }
    if (payment.status === "failed") return { status: "failed" };

    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) return { status: "pending" };
    const payload = await paystackVerify(secret, reference);
    const data = payload?.data;
    if (data?.status !== "success") return { status: "pending" };

    const result = await activateSubscription(reference, {
      amountKobo: Number(data.amount ?? 0),
      channel: data.channel ?? null,
    });
    if (result.status === "paid" || result.status === "duplicate") {
      return {
        status: "paid",
        plan: planLabel(result.plan),
        planKey: result.plan,
        periodEnd: result.periodEnd,
      };
    }
    return { status: result.status === "amount_mismatch" ? "failed" : "pending" };
  });
}
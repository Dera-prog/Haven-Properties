import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "../db/index.js";
import { subscriptionPayments } from "../db/schema.js";

export const PLAN_PRICES_KOBO = { growth: 1_000_000, portfolio: 2_500_000 } as const;
export type PaidPlan = keyof typeof PLAN_PRICES_KOBO;

export const SUBSCRIPTION_REFERENCE_PREFIX = "HVN-SUB-";
export const PLAN_PERIOD_DAYS = 30;

export function isPaidPlan(value: string): value is PaidPlan {
  return value === "growth" || value === "portfolio";
}

export function planLabel(plan: string): string {
  if (plan === "growth") return "Growth";
  if (plan === "portfolio") return "Portfolio";
  return "Starter";
}

export async function activeSubscription(workspaceId: string) {
  const [row] = await db
    .select()
    .from(subscriptionPayments)
    .where(
      and(
        eq(subscriptionPayments.workspaceId, workspaceId),
        eq(subscriptionPayments.status, "paid"),
        gt(subscriptionPayments.periodEnd, new Date()),
      ),
    )
    .orderBy(desc(subscriptionPayments.periodEnd))
    .limit(1);
  return row ?? null;
}

export type ActivationResult =
  | { status: "paid"; plan: string; periodEnd: Date }
  | { status: "duplicate"; plan: string; periodEnd: Date | null }
  | { status: "unknown" }
  | { status: "amount_mismatch" };

export async function activateSubscription(
  reference: string,
  info: { amountKobo: number; channel: string | null },
): Promise<ActivationResult> {
  return db.transaction(async (tx) => {
    const [attempt] = await tx
      .select()
      .from(subscriptionPayments)
      .where(eq(subscriptionPayments.reference, reference))
      .for("update")
      .limit(1);
    if (!attempt) return { status: "unknown" };
    if (attempt.status === "paid") {
      return { status: "duplicate", plan: attempt.plan, periodEnd: attempt.periodEnd };
    }
    if (Number(attempt.amountKobo) !== info.amountKobo) {
      await tx
        .update(subscriptionPayments)
        .set({ status: "failed" })
        .where(eq(subscriptionPayments.id, attempt.id));
      return { status: "amount_mismatch" };
    }

    const paidAt = new Date();
    const periodEnd = new Date(paidAt.getTime() + PLAN_PERIOD_DAYS * 24 * 60 * 60 * 1000);
    await tx
      .update(subscriptionPayments)
      .set({
        status: "paid",
        paidAt,
        periodStart: paidAt,
        periodEnd,
        channel: info.channel ?? "card",
      })
      .where(eq(subscriptionPayments.id, attempt.id));

    return { status: "paid", plan: attempt.plan, periodEnd };
  });
}
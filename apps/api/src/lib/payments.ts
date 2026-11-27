import { eq, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { charges, payments } from "../db/schema.js";
import { receiptReference } from "./money.js";

type Executor = Pick<typeof db, "select" | "insert">;

export type RecordedPayment = { id: string; reference: string; amountKobo: number };

export async function recordLeasePayment(
  exec: Executor,
  input: {
    leaseId: string;
    amountKobo: number;
    method: string;
    paidAt: Date;
    note?: string | null;
    recordedBy?: string | null;
  },
): Promise<RecordedPayment[]> {
  const chargeRows = await exec
    .select()
    .from(charges)
    .where(eq(charges.leaseId, input.leaseId))
    .orderBy(charges.dueDate);
  const paidRows = await exec
    .select({ chargeId: payments.chargeId, total: sql<string>`sum(${payments.amountKobo})` })
    .from(payments)
    .where(eq(payments.leaseId, input.leaseId))
    .groupBy(payments.chargeId);
  const paidByCharge = new Map(paidRows.map((r) => [r.chargeId, Number(r.total)]));

  let remaining = input.amountKobo;
  const created: RecordedPayment[] = [];

  for (const charge of chargeRows) {
    if (remaining <= 0) break;
    const balance = Number(charge.amountKobo) - (paidByCharge.get(charge.id) ?? 0);
    if (balance <= 0) continue;
    const portion = Math.min(balance, remaining);
    const [inserted] = await exec
      .insert(payments)
      .values({
        chargeId: charge.id,
        leaseId: input.leaseId,
        amountKobo: portion,
        method: input.method,
        paidAt: input.paidAt,
        reference: receiptReference(),
        note: input.note ?? null,
        recordedBy: input.recordedBy ?? null,
      })
      .returning({ id: payments.id, reference: payments.reference, amountKobo: payments.amountKobo });
    created.push({ ...inserted, amountKobo: Number(inserted.amountKobo) });
    remaining -= portion;
  }

  if (remaining > 0) {
    const [inserted] = await exec
      .insert(payments)
      .values({
        leaseId: input.leaseId,
        amountKobo: remaining,
        method: input.method,
        paidAt: input.paidAt,
        reference: receiptReference(),
        note: input.note ? `${input.note} (credit)` : "Credit balance",
        recordedBy: input.recordedBy ?? null,
      })
      .returning({ id: payments.id, reference: payments.reference, amountKobo: payments.amountKobo });
    created.push({ ...inserted, amountKobo: Number(inserted.amountKobo) });
  }

  return created;
}

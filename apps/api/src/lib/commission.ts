import { and, eq, gte } from "drizzle-orm";
import { db } from "../db/index.js";
import { activity } from "../db/schema.js";

export type CommissionSummary = {
  totalKobo: number;
  dealCount: number;
  soldCount: number;
  rentedCount: number;
  since: string;
  monthly: { month: string; label: string; feeKobo: number; dealCount: number }[];
};

export async function buildCommission(workspaceId: string, now: Date): Promise<CommissionSummary> {
  const seasonStartYear = now.getUTCMonth() < 1 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
  const since = new Date(Date.UTC(seasonStartYear, 1, 1));

  const rows = await db
    .select({ meta: activity.meta, createdAt: activity.createdAt })
    .from(activity)
    .where(and(eq(activity.workspaceId, workspaceId), gte(activity.createdAt, since)));
  const events = rows.filter((row) => row.meta.kind === "deal");

  const monthCount = (now.getUTCFullYear() - seasonStartYear) * 12 + (now.getUTCMonth() - 1) + 1;
  const monthly = Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(Date.UTC(seasonStartYear, 1 + index, 1));
    return {
      month: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
      feeKobo: 0,
      dealCount: 0,
    };
  });
  const byMonth = new Map(monthly.map((entry) => [entry.month, entry]));
  for (const event of events) {
    const entry = byMonth.get(event.createdAt.toISOString().slice(0, 7));
    if (!entry) continue;
    entry.feeKobo += Number(event.meta.feeKobo ?? 0);
    entry.dealCount += 1;
  }

  return {
    totalKobo: events.reduce((sum, event) => sum + Number(event.meta.feeKobo ?? 0), 0),
    dealCount: events.length,
    soldCount: events.filter((event) => event.meta.listingStatus === "sold").length,
    rentedCount: events.filter((event) => event.meta.listingStatus === "rented").length,
    since: since.toISOString(),
    monthly,
  };
}
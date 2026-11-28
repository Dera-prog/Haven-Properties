import type { FastifyInstance } from "fastify";
import { and, desc, eq, gte, inArray, ne } from "drizzle-orm";
import { db } from "../db/index.js";
import { activity, maintenanceRequests, properties, units } from "../db/schema.js";
import { buildBoard } from "../lib/rent.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { monthLabel } from "../lib/money.js";

export async function dashboardRoutes(app: FastifyInstance) {
  app.get("/dashboard", { preHandler: [requireUser, requireRole("owner", "agent")] }, async (request) => {
    const workspaceId = workspaceOf(request);
    const now = new Date();
    const board = await buildBoard(workspaceId, now);
    const { entries } = board;

    const propertyRows = await db
      .select()
      .from(properties)
      .where(eq(properties.workspaceId, workspaceId));
    const allUnits = propertyRows.length
      ? await db.select().from(units).where(inArray(units.propertyId, propertyRows.map((p) => p.id)))
      : [];

    const expectedKobo = entries.reduce((sum, e) => sum + e.amountKobo, 0);
    const outstandingKobo = entries.reduce((sum, e) => sum + e.balanceKobo, 0);
    const collectedKobo = expectedKobo - outstandingKobo;

    const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15));
    const lastBoard = await buildBoard(workspaceId, lastMonth);
    const lastExpected = lastBoard.entries.reduce((sum, e) => sum + e.amountKobo, 0);
    const lastCollected = lastExpected - lastBoard.entries.reduce((sum, e) => sum + e.balanceKobo, 0);
    const trendPct =
      lastCollected > 0 ? Math.round(((collectedKobo - lastCollected) / lastCollected) * 1000) / 10 : null;

    const openRepairs = await db
      .select()
      .from(maintenanceRequests)
      .where(
        and(eq(maintenanceRequests.workspaceId, workspaceId), ne(maintenanceRequests.status, "resolved")),
      );

    const febStartYear = now.getUTCMonth() < 1 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
    const activitySince = new Date(Date.UTC(febStartYear, 1, 1));
    const activityRows = await db
      .select()
      .from(activity)
      .where(and(eq(activity.workspaceId, workspaceId), gte(activity.createdAt, activitySince)))
      .orderBy(desc(activity.createdAt))
      .limit(30);

    const commissionRows = await db
      .select({ meta: activity.meta })
      .from(activity)
      .where(and(eq(activity.workspaceId, workspaceId), gte(activity.createdAt, activitySince)));
    const commissionEvents = commissionRows
      .map((row) => row.meta)
      .filter((meta) => meta.kind === "deal");
    const commission = {
      totalKobo: commissionEvents.reduce((sum, meta) => sum + Number(meta.feeKobo ?? 0), 0),
      dealCount: commissionEvents.length,
      soldCount: commissionEvents.filter((meta) => meta.listingStatus === "sold").length,
      rentedCount: commissionEvents.filter((meta) => meta.listingStatus === "rented").length,
      since: activitySince.toISOString(),
    };

    const occupied = allUnits.filter((u) => u.status === "occupied").length;

    const deals = propertyRows
      .filter((property) => property.listingStatus !== "available")
      .sort((a, b) => (b.closedAt?.getTime() ?? 0) - (a.closedAt?.getTime() ?? 0))
      .map((property) => ({
        propertyId: property.id,
        propertyName: property.name,
        photo: property.photo,
        tone: property.tone,
        listingStatus: property.listingStatus,
        partyName: property.partyName,
        landlordName: property.landlordName,
        agentFeeKobo: Number(property.agentFeeKobo),
        dealAmountKobo: Number(property.dealAmountKobo),
        closedAt: property.closedAt?.toISOString() ?? null,
      }));

    return {
      monthLabel: monthLabel(board.today),
      month: board.thisMonth,
      greetingName: request.user!.name.split(" ")[0],
      stats: {
        expectedKobo,
        collectedKobo,
        outstandingKobo,
        collectedPct: expectedKobo ? Math.round((collectedKobo / expectedKobo) * 100) : 0,
        trendPct,
        occupied,
        totalUnits: allUnits.length,
        occupancyPct: allUnits.length ? Math.round((occupied / allUnits.length) * 100) : 0,
        openRepairs: openRepairs.length,
        urgentRepairs: openRepairs.filter((r) => r.urgency === "urgent").length,
        overdueCount: entries.filter((e) => e.status === "overdue").length,
      },
      board: {
        paid: entries.filter((e) => e.status === "paid"),
        dueSoon: entries.filter((e) => e.status === "due" || e.status === "partial"),
        overdue: entries.filter((e) => e.status === "overdue"),
      },
      activity: activityRows,
      propertyCount: propertyRows.length,
      deals,
      commission,
    };
  });
}

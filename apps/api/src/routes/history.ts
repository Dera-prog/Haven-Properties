import type { FastifyInstance } from "fastify";
import { and, eq, gte, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import { activity, charges, leases, maintenanceRequests, payments, properties, tenants, units } from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { monthLabel, monthlyEquivalentKobo } from "../lib/money.js";
import { buildBoard } from "../lib/rent.js";

export async function historyRoutes(app: FastifyInstance) {
  app.get("/history", { preHandler: [requireUser, requireRole("owner", "agent")] }, async (request) => {
    const workspaceId = workspaceOf(request);
    const now = new Date();
    const today = now.toISOString().slice(0, 10);

    const propertyRows = await db
      .select()
      .from(properties)
      .where(eq(properties.workspaceId, workspaceId))
      .orderBy(properties.createdAt);
    const propertyIds = propertyRows.map((property) => property.id);

    const [unitRows, tenantRows, repairRows, board] = await Promise.all([
      propertyIds.length ? db.select().from(units).where(inArray(units.propertyId, propertyIds)) : [],
      db.select({ id: tenants.id }).from(tenants).where(eq(tenants.workspaceId, workspaceId)),
      db.select().from(maintenanceRequests).where(eq(maintenanceRequests.workspaceId, workspaceId)),
      buildBoard(workspaceId, now),
    ]);

    const paymentRows = propertyIds.length
      ? await db
          .select({
            id: payments.id,
            chargeId: payments.chargeId,
            amountKobo: payments.amountKobo,
            method: payments.method,
            paidAt: payments.paidAt,
            reference: payments.reference,
            propertyId: properties.id,
            propertyName: properties.name,
            unitLabel: units.label,
            tenantName: tenants.name,
          })
          .from(payments)
          .innerJoin(leases, eq(payments.leaseId, leases.id))
          .innerJoin(units, eq(leases.unitId, units.id))
          .innerJoin(properties, eq(units.propertyId, properties.id))
          .innerJoin(tenants, eq(leases.tenantId, tenants.id))
          .where(eq(properties.workspaceId, workspaceId))
      : [];

    const chargeRows = propertyIds.length
      ? await db
          .select({
            id: charges.id,
            dueDate: charges.dueDate,
            amountKobo: charges.amountKobo,
          })
          .from(charges)
          .innerJoin(leases, eq(charges.leaseId, leases.id))
          .innerJoin(units, eq(leases.unitId, units.id))
          .innerJoin(properties, eq(units.propertyId, properties.id))
          .where(eq(properties.workspaceId, workspaceId))
      : [];

    const paidByCharge = new Map<string, number>();
    for (const payment of paymentRows) {
      if (!payment.chargeId) continue;
      paidByCharge.set(payment.chargeId, (paidByCharge.get(payment.chargeId) ?? 0) + Number(payment.amountKobo));
    }

    const collectedKobo = paymentRows.reduce((sum, payment) => sum + Number(payment.amountKobo), 0);
    const paidTimes = paymentRows.map((payment) => new Date(payment.paidAt).getTime());
    const firstPaymentAt = paidTimes.length ? new Date(Math.min(...paidTimes)).toISOString() : null;
    const latestPaymentAt = paidTimes.length ? new Date(Math.max(...paidTimes)).toISOString() : null;

    const dueCharges = chargeRows.filter((charge) => charge.dueDate <= today);
    const expectedKobo = dueCharges.reduce((sum, charge) => sum + Number(charge.amountKobo), 0);
    const coveredKobo = dueCharges.reduce(
      (sum, charge) => sum + Math.min(paidByCharge.get(charge.id) ?? 0, Number(charge.amountKobo)),
      0,
    );
    const settledCount = dueCharges.filter(
      (charge) => (paidByCharge.get(charge.id) ?? 0) >= Number(charge.amountKobo),
    ).length;

    const seasonStartYear = now.getUTCMonth() < 1 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
    const monthCount = (now.getUTCFullYear() - seasonStartYear) * 12 + (now.getUTCMonth() - 1) + 1;
    const monthly = Array.from({ length: monthCount }, (_, index) => {
      const date = new Date(Date.UTC(seasonStartYear, 1 + index, 1));
      const month = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
      return {
        month,
        label: date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
        collectedKobo: 0,
        chargedKobo: 0,
        paymentCount: 0,
      };
    });
    const monthByKey = new Map(monthly.map((entry) => [entry.month, entry]));
    for (const payment of paymentRows) {
      const entry = monthByKey.get(new Date(payment.paidAt).toISOString().slice(0, 7));
      if (!entry) continue;
      entry.collectedKobo += Number(payment.amountKobo);
      entry.paymentCount += 1;
    }
    for (const charge of chargeRows) {
      const entry = monthByKey.get(charge.dueDate.slice(0, 7));
      if (!entry) continue;
      entry.chargedKobo += Number(charge.amountKobo);
    }

    const thisYearKobo = paymentRows
      .filter((payment) => new Date(payment.paidAt).getUTCFullYear() === now.getUTCFullYear())
      .reduce((sum, payment) => sum + Number(payment.amountKobo), 0);

    const allTimeByMonth = new Map<string, number>();
    for (const payment of paymentRows) {
      const key = new Date(payment.paidAt).toISOString().slice(0, 7);
      allTimeByMonth.set(key, (allTimeByMonth.get(key) ?? 0) + Number(payment.amountKobo));
    }
    let biggestMonth: { month: string; label: string; collectedKobo: number } | null = null;
    for (const [month, amount] of allTimeByMonth) {
      if (!biggestMonth || amount > biggestMonth.collectedKobo) {
        biggestMonth = { month, label: monthLabel(`${month}-01`), collectedKobo: amount };
      }
    }

    const biggestPaymentRow = paymentRows.reduce<(typeof paymentRows)[number] | null>(
      (best, payment) => (!best || Number(payment.amountKobo) > Number(best.amountKobo) ? payment : best),
      null,
    );
    const biggestPayment = biggestPaymentRow
      ? {
          amountKobo: Number(biggestPaymentRow.amountKobo),
          tenantName: biggestPaymentRow.tenantName,
          propertyName: biggestPaymentRow.propertyName,
          paidAt: new Date(biggestPaymentRow.paidAt).toISOString(),
          reference: biggestPaymentRow.reference,
        }
      : null;

    const methodMap = new Map<string, { method: string; amountKobo: number; count: number }>();
    for (const payment of paymentRows) {
      const entry = methodMap.get(payment.method) ?? { method: payment.method, amountKobo: 0, count: 0 };
      entry.amountKobo += Number(payment.amountKobo);
      entry.count += 1;
      methodMap.set(payment.method, entry);
    }
    const methods = [...methodMap.values()].sort((a, b) => b.amountKobo - a.amountKobo);

    const commissionSince = new Date(Date.UTC(seasonStartYear, 1, 1));
    const commissionRows = await db
      .select({ meta: activity.meta })
      .from(activity)
      .where(and(eq(activity.workspaceId, workspaceId), gte(activity.createdAt, commissionSince)));
    const commissionEvents = commissionRows.map((row) => row.meta).filter((meta) => meta.kind === "deal");
    const commission = {
      totalKobo: commissionEvents.reduce((sum, meta) => sum + Number(meta.feeKobo ?? 0), 0),
      dealCount: commissionEvents.length,
      soldCount: commissionEvents.filter((meta) => meta.listingStatus === "sold").length,
      rentedCount: commissionEvents.filter((meta) => meta.listingStatus === "rented").length,
      since: commissionSince.toISOString(),
    };

    const propertiesWithHistory = propertyRows.map((property) => {
      const propertyUnits = unitRows.filter((unit) => unit.propertyId === property.id);
      const occupied = propertyUnits.filter((unit) => unit.status === "occupied").length;
      const propertyPayments = paymentRows.filter((payment) => payment.propertyId === property.id);
      const lastPaid = propertyPayments.reduce(
        (latest, payment) => Math.max(latest, new Date(payment.paidAt).getTime()),
        0,
      );
      return {
        id: property.id,
        name: property.name,
        city: property.city,
        state: property.state,
        tone: property.tone,
        photo: property.photo,
        landlordName: property.landlordName,
        listingStatus: property.listingStatus,
        partyName: property.partyName,
        agentFeeKobo: Number(property.agentFeeKobo),
        dealAmountKobo: Number(property.dealAmountKobo),
        closedAt: property.closedAt?.toISOString() ?? null,
        unitCount: propertyUnits.length,
        occupied,
        monthlyIncomeKobo: propertyUnits
          .filter((unit) => unit.status === "occupied")
          .reduce((sum, unit) => sum + monthlyEquivalentKobo(Number(unit.rentKobo), unit.frequency), 0),
        collectedKobo: propertyPayments.reduce((sum, payment) => sum + Number(payment.amountKobo), 0),
        paymentCount: propertyPayments.length,
        lastPaymentAt: lastPaid ? new Date(lastPaid).toISOString() : null,
        arrearsKobo: board.entries
          .filter((entry) => entry.propertyId === property.id)
          .reduce((sum, entry) => sum + entry.balanceKobo, 0),
      };
    });

    const resolvedRepairs = repairRows.filter((repair) => repair.resolvedAt);
    const resolutionDays = resolvedRepairs.map(
      (repair) => (new Date(repair.resolvedAt!).getTime() - new Date(repair.createdAt).getTime()) / 86_400_000,
    );
    const avgResolutionDays = resolutionDays.length
      ? Math.round((resolutionDays.reduce((sum, days) => sum + days, 0) / resolutionDays.length) * 10) / 10
      : null;

    const earliestProperty = propertyRows[0]?.createdAt ? new Date(propertyRows[0].createdAt).toISOString() : null;
    const sinceCandidates = [firstPaymentAt, earliestProperty].filter((value): value is string => Boolean(value));
    const since = sinceCandidates.length ? sinceCandidates.sort()[0] : null;
    const sinceDate = since ? new Date(since) : now;
    const monthsActive =
      (now.getUTCFullYear() - sinceDate.getUTCFullYear()) * 12 + (now.getUTCMonth() - sinceDate.getUTCMonth()) + 1;

    return {
      today,
      since,
      monthsActive,
      lifetime: {
        collectedKobo,
        paymentCount: paymentRows.length,
        expectedKobo,
        arrearsKobo: Math.max(expectedKobo - coveredKobo, 0),
        rentSettledPct: dueCharges.length ? Math.round((settledCount / dueCharges.length) * 100) : 0,
        thisYearKobo,
        propertyCount: propertyRows.length,
        unitCount: unitRows.length,
        occupied: unitRows.filter((unit) => unit.status === "occupied").length,
        tenantCount: tenantRows.length,
        repairs: repairRows.length,
        resolvedRepairs: resolvedRepairs.length,
        openRepairs: repairRows.length - resolvedRepairs.length,
        urgentRepairs: repairRows.filter((repair) => repair.urgency === "urgent" && !repair.resolvedAt).length,
        avgResolutionDays,
      },
      monthly,
      methods,
      properties: propertiesWithHistory,
      records: { firstPaymentAt, latestPaymentAt, biggestMonth, biggestPayment },
      commission,
    };
  });
}

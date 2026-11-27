import { and, eq, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import { charges, leases, payments, properties, tenants, units } from "../db/schema.js";
import { daysBetween, initials, monthKey, monthlyEquivalentKobo } from "./money.js";

export type ChargeStatus = "paid" | "partial" | "due" | "overdue";

export type BoardEntry = {
  leaseId: string;
  chargeId: string;
  tenantId: string;
  tenantName: string;
  tenantInitials: string;
  tenantPhone: string;
  propertyId: string;
  propertyName: string;
  unitId: string;
  unitLabel: string;
  rentKobo: number;
  frequency: string;
  virtualAccountNumber: string;
  virtualBank: string;
  dueDate: string;
  amountKobo: number;
  paidKobo: number;
  balanceKobo: number;
  status: ChargeStatus;
  daysLate: number;
  dueInDays: number;
};

type LeaseJoinRow = {
  leaseId: string;
  unitId: string;
  unitLabel: string;
  propertyId: string;
  propertyName: string;
  tenantId: string;
  tenantName: string;
  tenantPhone: string;
  rentKobo: number;
  frequency: string;
  virtualAccountNumber: string;
  virtualBank: string;
};

export function pickCurrentCharge<T extends { id: string; dueDate: string; amountKobo: number | string }>(
  list: T[],
  paidByCharge: Map<string, number>,
  thisMonth: string,
): T | undefined {
  if (list.length === 0) return undefined;
  const sorted = list.slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const isUnpaid = (c: T) => (paidByCharge.get(c.id) ?? 0) < Number(c.amountKobo);
  const arrears = sorted.find((c) => isUnpaid(c) && monthKey(c.dueDate) < thisMonth);
  if (arrears) return arrears;
  const currentMonth = sorted.find((c) => monthKey(c.dueDate) === thisMonth);
  if (currentMonth) return currentMonth;
  return sorted.find(isUnpaid) ?? sorted[sorted.length - 1];
}

export async function loadLeaseRows(workspaceId: string): Promise<LeaseJoinRow[]> {
  return db
    .select({
      leaseId: leases.id,
      unitId: units.id,
      unitLabel: units.label,
      propertyId: properties.id,
      propertyName: properties.name,
      tenantId: tenants.id,
      tenantName: tenants.name,
      tenantPhone: tenants.phone,
      rentKobo: leases.rentKobo,
      frequency: leases.frequency,
      virtualAccountNumber: leases.virtualAccountNumber,
      virtualBank: leases.virtualBank,
    })
    .from(leases)
    .innerJoin(units, eq(leases.unitId, units.id))
    .innerJoin(properties, eq(units.propertyId, properties.id))
    .innerJoin(tenants, eq(leases.tenantId, tenants.id))
    .where(and(eq(properties.workspaceId, workspaceId), eq(leases.status, "active")));
}

export async function buildBoard(workspaceId: string, at = new Date()) {
  const leaseRows = await loadLeaseRows(workspaceId);
  const leaseIds = leaseRows.map((l) => l.leaseId);
  const today = at.toISOString().slice(0, 10);
  const thisMonth = monthKey(today);

  const chargeRows = leaseIds.length
    ? await db.select().from(charges).where(inArray(charges.leaseId, leaseIds))
    : [];
  const paymentRows = leaseIds.length
    ? await db.select().from(payments).where(inArray(payments.leaseId, leaseIds))
    : [];

  const paidByCharge = new Map<string, number>();
  for (const p of paymentRows) {
    if (!p.chargeId) continue;
    paidByCharge.set(p.chargeId, (paidByCharge.get(p.chargeId) ?? 0) + Number(p.amountKobo));
  }

  const chargesByLease = new Map<string, typeof chargeRows>();
  for (const c of chargeRows) {
    const list = chargesByLease.get(c.leaseId) ?? [];
    list.push(c);
    chargesByLease.set(c.leaseId, list);
  }

  const entries: BoardEntry[] = [];
  for (const lease of leaseRows) {
    const list = chargesByLease.get(lease.leaseId) ?? [];
    const current = pickCurrentCharge(list, paidByCharge, thisMonth);
    if (!current) continue;

    const amountKobo = Number(current.amountKobo);
    const paidKobo = Math.min(paidByCharge.get(current.id) ?? 0, amountKobo);
    const balanceKobo = Math.max(amountKobo - paidKobo, 0);
    let status: ChargeStatus = "paid";
    if (balanceKobo > 0) {
      if (current.dueDate < today) status = "overdue";
      else status = paidKobo > 0 ? "partial" : "due";
    }
    const daysLate = current.dueDate < today ? daysBetween(current.dueDate, today) : 0;

    entries.push({
      leaseId: lease.leaseId,
      chargeId: current.id,
      tenantId: lease.tenantId,
      tenantName: lease.tenantName,
      tenantInitials: initials(lease.tenantName),
      tenantPhone: lease.tenantPhone,
      propertyId: lease.propertyId,
      propertyName: lease.propertyName,
      unitId: lease.unitId,
      unitLabel: lease.unitLabel,
      rentKobo: Number(lease.rentKobo),
      frequency: lease.frequency,
      virtualAccountNumber: lease.virtualAccountNumber,
      virtualBank: lease.virtualBank,
      dueDate: current.dueDate,
      amountKobo,
      paidKobo,
      balanceKobo,
      status,
      daysLate,
      dueInDays: daysLate > 0 ? 0 : Math.max(daysBetween(today, current.dueDate), 0),
    });
  }

  entries.sort((a, b) => b.daysLate - a.daysLate);
  return { entries, chargeRows, paymentRows, leaseRows, today, thisMonth };
}

export async function propertySummaries(workspaceId: string, at = new Date()) {
  const board = await buildBoard(workspaceId, at);
  const props = await db
    .select()
    .from(properties)
    .where(eq(properties.workspaceId, workspaceId))
    .orderBy(properties.createdAt);
  const unitRows = props.length
    ? await db.select().from(units).where(inArray(units.propertyId, props.map((p) => p.id)))
    : [];

  return props.map((property) => {
    const propertyUnits = unitRows.filter((u) => u.propertyId === property.id);
    const occupied = propertyUnits.filter((u) => u.status === "occupied").length;
    const entries = board.entries.filter((e) => e.propertyId === property.id);
    const monthlyIncome = propertyUnits
      .filter((u) => u.status === "occupied")
      .reduce((sum, u) => sum + monthlyEquivalentKobo(Number(u.rentKobo), u.frequency), 0);
    const arrears = entries
      .filter((e) => e.status === "overdue" || e.status === "partial")
      .reduce((sum, e) => sum + e.balanceKobo, 0);
    return {
      ...property,
      unitCount: propertyUnits.length,
      occupied,
      vacant: propertyUnits.length - occupied,
      monthlyIncomeKobo: monthlyIncome,
      arrearsKobo: arrears,
      overdueCount: entries.filter((e) => e.status === "overdue").length,
      preview: propertyUnits.slice(0, 4),
    };
  });
}

import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import {
  activity,
  charges,
  leases,
  payments,
  properties,
  tenants,
  units,
  users,
} from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { propertySummaries } from "../lib/rent.js";
import { createChargeSchedule, virtualAccount } from "../lib/billing.js";
import { hashPassword } from "../lib/auth.js";
import { initials, monthLabel, monthlyEquivalentKobo, todayISO } from "../lib/money.js";

const propertySchema = z.object({
  name: z.string().min(2, "Enter a property name"),
  address: z.string().min(3, "Enter the street address"),
  city: z.string().min(2, "Enter a city"),
  state: z.string().min(2, "Enter a state"),
  units: z
    .array(
      z.object({
        label: z.string().min(1),
        rentKobo: z.number().int().positive(),
        frequency: z.enum(["monthly", "quarterly", "biannual", "annual"]).default("monthly"),
        bedrooms: z.number().int().min(0).max(10).default(1),
      }),
    )
    .max(60)
    .optional(),
});

const tenantSchema = z.object({
  name: z.string().min(2, "Enter the tenant's name"),
  phone: z.string().min(7, "Enter a phone number"),
  email: z.string().email().optional().or(z.literal("")),
  rentKobo: z.number().int().positive(),
  frequency: z.enum(["monthly", "quarterly", "biannual", "annual"]).default("monthly"),
  startDate: z.string().min(10),
  endDate: z.string().min(10),
  installments: z.number().int().min(1).max(12).default(1),
});

export async function propertyRoutes(app: FastifyInstance) {
  const managers = { preHandler: [requireUser, requireRole("owner", "agent")] };

  app.get("/properties", { preHandler: requireUser }, async (request) => {
    const workspaceId = workspaceOf(request);
    const list = await propertySummaries(workspaceId);
    return {
      properties: list,
      totals: {
        propertyCount: list.length,
        unitCount: list.reduce((s, p) => s + p.unitCount, 0),
        monthlyIncomeKobo: list.reduce((s, p) => s + p.monthlyIncomeKobo, 0),
        arrearsKobo: list.reduce((s, p) => s + p.arrearsKobo, 0),
      },
    };
  });

  app.post("/properties", managers, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const body = propertySchema.parse(request.body);
    const [property] = await db
      .insert(properties)
      .values({
        workspaceId,
        name: body.name.trim(),
        address: body.address.trim(),
        city: body.city.trim(),
        state: body.state.trim(),
      })
      .returning();

    if (body.units?.length) {
      await db.insert(units).values(
        body.units.map((u) => ({
          propertyId: property.id,
          label: u.label.trim(),
          rentKobo: u.rentKobo,
          frequency: u.frequency,
          bedrooms: u.bedrooms,
        })),
      );
    }

    await db.insert(activity).values({
      workspaceId,
      type: "tenant",
      title: "Property added",
      subtitle: `${property.name} · ${property.city}`,
    });

    return reply.code(201).send({ property });
  });

  app.get("/properties/:id", { preHandler: requireUser }, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const [property] = await db
      .select()
      .from(properties)
      .where(and(eq(properties.id, id), eq(properties.workspaceId, workspaceId)))
      .limit(1);
    if (!property) return reply.code(404).send({ error: "not_found", message: "Property not found" });

    const unitRows = await db.select().from(units).where(eq(units.propertyId, id)).orderBy(asc(units.label));
    const unitIds = unitRows.map((u) => u.id);
    const leaseRows = unitIds.length
      ? await db
          .select({
            leaseId: leases.id,
            unitId: leases.unitId,
            tenantId: tenants.id,
            tenantName: tenants.name,
            tenantPhone: tenants.phone,
            rentKobo: leases.rentKobo,
            frequency: leases.frequency,
            virtualAccountNumber: leases.virtualAccountNumber,
            virtualBank: leases.virtualBank,
          })
          .from(leases)
          .innerJoin(tenants, eq(leases.tenantId, tenants.id))
          .where(and(inArray(leases.unitId, unitIds), eq(leases.status, "active")))
      : [];

    const leaseIds = leaseRows.map((l) => l.leaseId);
    const chargeRows = leaseIds.length
      ? await db.select().from(charges).where(inArray(charges.leaseId, leaseIds))
      : [];
    const paymentRows = leaseIds.length
      ? await db.select().from(payments).where(inArray(payments.leaseId, leaseIds))
      : [];

    const today = todayISO();
    const thisMonth = today.slice(0, 7);
    const paidByCharge = new Map<string, number>();
    for (const p of paymentRows) {
      if (p.chargeId) paidByCharge.set(p.chargeId, (paidByCharge.get(p.chargeId) ?? 0) + Number(p.amountKobo));
    }

    const unitDetails = unitRows.map((unit) => {
      const lease = leaseRows.find((l) => l.unitId === unit.id);
      const unitCharges = chargeRows
        .filter((c) => c.leaseId === lease?.leaseId)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      const current =
        unitCharges.find((c) => c.dueDate.startsWith(thisMonth)) ??
        unitCharges.find((c) => (paidByCharge.get(c.id) ?? 0) < Number(c.amountKobo)) ??
        unitCharges[unitCharges.length - 1];
      const paid = current ? paidByCharge.get(current.id) ?? 0 : 0;
      const amount = current ? Number(current.amountKobo) : 0;
      let status = "vacant";
      if (lease && current) {
        if (paid >= amount) status = "paid";
        else if (current.dueDate < today) status = "overdue";
        else status = paid > 0 ? "partial" : "due";
      }
      return {
        ...unit,
        rentKobo: Number(unit.rentKobo),
        tenant: lease
          ? {
              id: lease.tenantId,
              name: lease.tenantName,
              phone: lease.tenantPhone,
              initials: initials(lease.tenantName),
            }
          : null,
        leaseId: lease?.leaseId ?? null,
        dueDate: current?.dueDate ?? null,
        amountKobo: amount,
        paidKobo: paid,
        balanceKobo: Math.max(amount - paid, 0),
        status,
      };
    });

    return {
      property,
      units: unitDetails,
      totals: {
        occupied: unitDetails.filter((u) => u.tenant).length,
        vacant: unitDetails.filter((u) => !u.tenant).length,
        monthlyIncomeKobo: unitDetails
          .filter((u) => u.tenant)
          .reduce((s, u) => s + monthlyEquivalentKobo(u.rentKobo, u.frequency), 0),
        arrearsKobo: unitDetails.reduce((s, u) => s + u.balanceKobo, 0),
      },
    };
  });

  app.post("/properties/:id/units", managers, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const body = z
      .object({
        label: z.string().min(1),
        rentKobo: z.number().int().positive(),
        frequency: z.enum(["monthly", "quarterly", "biannual", "annual"]).default("monthly"),
        bedrooms: z.number().int().min(0).max(10).default(1),
      })
      .parse(request.body);
    const [property] = await db
      .select()
      .from(properties)
      .where(and(eq(properties.id, id), eq(properties.workspaceId, workspaceId)))
      .limit(1);
    if (!property) return reply.code(404).send({ error: "not_found", message: "Property not found" });
    const [unit] = await db
      .insert(units)
      .values({ propertyId: id, label: body.label.trim(), rentKobo: body.rentKobo, frequency: body.frequency, bedrooms: body.bedrooms })
      .returning();
    return reply.code(201).send({ unit });
  });

  app.get("/units/:id", { preHandler: requireUser }, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const [row] = await db
      .select({ unit: units, property: properties })
      .from(units)
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .where(and(eq(units.id, id), eq(properties.workspaceId, workspaceId)))
      .limit(1);
    if (!row) return reply.code(404).send({ error: "not_found", message: "Unit not found" });

    const [lease] = await db
      .select({ lease: leases, tenant: tenants })
      .from(leases)
      .innerJoin(tenants, eq(leases.tenantId, tenants.id))
      .where(and(eq(leases.unitId, id), eq(leases.status, "active")))
      .limit(1);

    const chargeRows = lease
      ? await db.select().from(charges).where(eq(charges.leaseId, lease.lease.id)).orderBy(desc(charges.dueDate))
      : [];
    const paymentRows = lease
      ? await db.select().from(payments).where(eq(payments.leaseId, lease.lease.id)).orderBy(desc(payments.paidAt))
      : [];

    return {
      unit: { ...row.unit, rentKobo: Number(row.unit.rentKobo) },
      property: row.property,
      lease: lease ? { ...lease.lease, rentKobo: Number(lease.lease.rentKobo), tenant: lease.tenant } : null,
      charges: chargeRows.map((c) => ({ ...c, amountKobo: Number(c.amountKobo) })),
      payments: paymentRows.map((p) => ({ ...p, amountKobo: Number(p.amountKobo) })),
    };
  });

  app.post("/units/:id/tenant", managers, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const body = tenantSchema.parse(request.body);
    const [row] = await db
      .select({ unit: units, property: properties })
      .from(units)
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .where(and(eq(units.id, id), eq(properties.workspaceId, workspaceId)))
      .limit(1);
    if (!row) return reply.code(404).send({ error: "not_found", message: "Unit not found" });
    if (row.unit.status === "occupied") {
      return reply.code(409).send({ error: "occupied", message: "This unit already has a tenant" });
    }

    const email = body.email?.trim().toLowerCase() || null;
    let tenantUserId: string | null = null;
    if (email) {
      const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      if (existing) {
        tenantUserId = existing.id;
      } else {
        const [created] = await db
          .insert(users)
          .values({
            workspaceId,
            name: body.name.trim(),
            email,
            phone: body.phone.trim(),
            passwordHash: hashPassword("haven2026"),
            role: "tenant",
          })
          .returning();
        tenantUserId = created.id;
      }
    }

    const [tenant] = await db
      .insert(tenants)
      .values({
        workspaceId,
        userId: tenantUserId,
        name: body.name.trim(),
        phone: body.phone.trim(),
        email,
      })
      .returning();

    const [lease] = await db
      .insert(leases)
      .values({
        unitId: id,
        tenantId: tenant.id,
        startDate: body.startDate,
        endDate: body.endDate,
        rentKobo: body.rentKobo,
        frequency: body.frequency,
        installments: body.installments,
        virtualAccountNumber: virtualAccount(),
      })
      .returning();

    await createChargeSchedule({
      leaseId: lease.id,
      startDate: body.startDate,
      endDate: body.endDate,
      rentKobo: body.rentKobo,
      frequency: body.frequency,
      installments: body.installments,
    });

    await db.update(units).set({ status: "occupied", rentKobo: body.rentKobo, frequency: body.frequency }).where(eq(units.id, id));

    await db.insert(activity).values({
      workspaceId,
      type: "tenant",
      title: "New tenant added",
      subtitle: `${tenant.name} joined ${row.unit.label} · ${row.property.name}`,
    });

    return reply.code(201).send({ tenant, lease, loginEmail: email, temporaryPassword: email ? "haven2026" : null });
  });
}

import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import {
  activity,
  charges,
  leases,
  maintenanceRequests,
  payments,
  properties,
  tenants,
  units,
  users,
} from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { pickCurrentCharge, propertySummaries } from "../lib/rent.js";
import { createChargeSchedule, virtualAccount } from "../lib/billing.js";
import { hashPassword } from "../lib/auth.js";
import { initials, monthLabel, monthlyEquivalentKobo, todayISO } from "../lib/money.js";

const propertySchema = z.object({
  name: z.string().min(2, "Enter a property name"),
  address: z.string().min(3, "Enter the street address"),
  city: z.string().min(2, "Enter a city"),
  state: z.string().min(2, "Enter a state"),
  photo: z
    .string()
    .max(1_500_000, "That photo is too large — use one under 1 MB")
    .regex(/^data:image\/(png|jpe?g|webp);base64,/i, "Upload a JPG or PNG photo")
    .optional(),
  landlordName: z.string().trim().max(120).optional(),
  landlordPhone: z.string().trim().max(30).optional(),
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
  phone: z.string().trim().regex(/^\d{11}$/, "Enter an 11-digit phone number"),
  email: z.string().email().optional().or(z.literal("")),
  rentKobo: z.number().int().positive(),
  frequency: z.enum(["monthly", "quarterly", "biannual", "annual"]).default("monthly"),
  startDate: z.string().min(10),
  endDate: z.string().min(10),
  installments: z.number().int().min(1).max(12).default(1),
});

export async function propertyRoutes(app: FastifyInstance) {
  const managers = { preHandler: [requireUser, requireRole("owner", "agent")] };

  app.get("/properties", managers, async (request) => {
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
        photo: body.photo ?? null,
        landlordName: body.landlordName?.trim() || null,
        landlordPhone: body.landlordPhone?.trim() || null,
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

  app.delete("/properties/:id", managers, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const [property] = await db
      .select({ id: properties.id })
      .from(properties)
      .where(and(eq(properties.id, id), eq(properties.workspaceId, workspaceId)))
      .limit(1);
    if (!property) return reply.code(404).send({ error: "not_found", message: "Property not found" });

    const leased = await db
      .select({ id: leases.id })
      .from(leases)
      .innerJoin(units, eq(leases.unitId, units.id))
      .where(eq(units.propertyId, id))
      .limit(1);
    if (leased.length > 0) {
      return reply.code(409).send({
        error: "property_has_lease",
        message: "This property has tenants and rent history, so it can't be deleted.",
      });
    }

    await db.delete(properties).where(eq(properties.id, id));
    return { deleted: true };
  });

  app.get("/properties/:id", managers, async (request, reply) => {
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
    const complaintRows = unitIds.length
      ? await db
          .select({
            id: maintenanceRequests.id,
            unitId: maintenanceRequests.unitId,
            title: maintenanceRequests.title,
            category: maintenanceRequests.category,
            description: maintenanceRequests.description,
            urgency: maintenanceRequests.urgency,
            status: maintenanceRequests.status,
            createdAt: maintenanceRequests.createdAt,
            resolvedAt: maintenanceRequests.resolvedAt,
          })
          .from(maintenanceRequests)
          .where(inArray(maintenanceRequests.unitId, unitIds))
          .orderBy(desc(maintenanceRequests.createdAt))
      : [];

    const today = todayISO();
    const thisMonth = today.slice(0, 7);
    const paidByCharge = new Map<string, number>();
    for (const p of paymentRows) {
      if (p.chargeId) paidByCharge.set(p.chargeId, (paidByCharge.get(p.chargeId) ?? 0) + Number(p.amountKobo));
    }

    const unitDetails = unitRows.map((unit) => {
      const lease = leaseRows.find((l) => l.unitId === unit.id);
      const unitCharges = chargeRows.filter((c) => c.leaseId === lease?.leaseId);
      const current = pickCurrentCharge(unitCharges, paidByCharge, thisMonth);
      const paid = current ? paidByCharge.get(current.id) ?? 0 : 0;
      const amount = current ? Number(current.amountKobo) : 0;
      let status = "vacant";
      if (lease && current) {
        if (paid >= amount) status = "paid";
        else if (current.dueDate < today) status = "overdue";
        else status = paid > 0 ? "partial" : "due";
      }
      const complaints = complaintRows.filter((c) => c.unitId === unit.id);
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
        complaints,
        openComplaints: complaints.filter((c) => c.status !== "resolved").length,
        dueDate: current?.dueDate ?? null,
        amountKobo: amount,
        paidKobo: paid,
        balanceKobo: Math.max(amount - paid, 0),
        status,
      };
    });

    let dealId: string | null = null;
    if (property.listingStatus !== "available") {
      const dealRows = await db
        .select({ id: activity.id, meta: activity.meta })
        .from(activity)
        .where(eq(activity.workspaceId, workspaceId))
        .orderBy(desc(activity.createdAt));
      const match = dealRows.find(
        (row) =>
          row.meta.kind === "deal" &&
          ((typeof row.meta.propertyId === "string" && row.meta.propertyId === property.id) ||
            row.meta.propertyName === property.name),
      );
      dealId = match?.id ?? null;
    }

    return {
      property,
      units: unitDetails,
      totals: {
        occupied: unitDetails.filter((u) => u.tenant).length,
        vacant: unitDetails.filter((u) => !u.tenant).length,
        tenantCount: unitDetails.filter((u) => u.tenant).length,
        openComplaints: unitDetails.reduce((sum, u) => sum + u.openComplaints, 0),
        monthlyIncomeKobo: unitDetails
          .filter((u) => u.tenant)
          .reduce((s, u) => s + monthlyEquivalentKobo(u.rentKobo, u.frequency), 0),
        arrearsKobo: unitDetails.reduce((s, u) => s + u.balanceKobo, 0),
      },
      dealId,
    };
  });

  app.patch("/properties/:id/status", managers, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const body = z
      .object({
        status: z.enum(["available", "rented", "sold"]),
        partyName: z.string().trim().max(120).optional(),
        agentFeeKobo: z.number().int().min(0).max(1_000_000_000).optional(),
        dealAmountKobo: z.number().int().min(0).max(100_000_000_000).optional(),
        closedAt: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the date the deal closed")
          .optional(),
        landlordName: z.string().trim().max(120).optional(),
        landlordPhone: z.string().trim().max(30).optional(),
      })
      .parse(request.body);

    const [property] = await db
      .select()
      .from(properties)
      .where(and(eq(properties.id, id), eq(properties.workspaceId, workspaceId)))
      .limit(1);
    if (!property) return reply.code(404).send({ error: "not_found", message: "Property not found" });

    if (body.status !== "available" && !body.partyName) {
      return reply.code(400).send({
        error: "party_required",
        message: body.status === "sold" ? "Enter the buyer's name" : "Enter the tenant's name",
      });
    }

    const closed = body.status !== "available";
    const [updated] = await db
      .update(properties)
      .set({
        listingStatus: body.status,
        partyName: closed ? body.partyName!.trim() : null,
        agentFeeKobo: closed ? body.agentFeeKobo ?? 0 : 0,
        dealAmountKobo: closed ? body.dealAmountKobo ?? 0 : 0,
        closedAt: closed ? new Date(`${body.closedAt ?? todayISO()}T00:00:00.000Z`) : null,
        landlordName: body.landlordName !== undefined ? body.landlordName || null : property.landlordName,
        landlordPhone: body.landlordPhone !== undefined ? body.landlordPhone || null : property.landlordPhone,
      })
      .where(eq(properties.id, id))
      .returning();

    const fee = Number(updated.agentFeeKobo);
    const dealAmount = Number(updated.dealAmountKobo);
    await db.insert(activity).values({
      workspaceId,
      type: closed ? "sale" : "tenant",
      title: closed
        ? body.status === "sold"
          ? "Property sold"
          : "Property rented out"
        : "Property back on market",
      subtitle: closed
        ? `${updated.name} · ${updated.partyName} · fee ₦${(fee / 100).toLocaleString("en-NG")}`
        : updated.name,
      meta: closed
        ? {
            kind: "deal",
            listingStatus: body.status,
            propertyId: updated.id,
            propertyName: updated.name,
            city: updated.city,
            state: updated.state,
            partyName: updated.partyName,
            amountKobo: dealAmount,
            feeKobo: fee,
          }
        : {},
    });

    return { property: updated };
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

  app.delete("/units/:id", managers, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };
    const [row] = await db
      .select({ unitId: units.id })
      .from(units)
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .where(and(eq(units.id, id), eq(properties.workspaceId, workspaceId)))
      .limit(1);
    if (!row) return reply.code(404).send({ error: "not_found", message: "Unit not found" });

    const [lease] = await db.select({ id: leases.id }).from(leases).where(eq(leases.unitId, id)).limit(1);
    if (lease) {
      return reply.code(409).send({
        error: "unit_has_lease",
        message: "This unit has a lease and rent history, so it can't be deleted.",
      });
    }

    await db.delete(units).where(eq(units.id, id));
    return { deleted: true };
  });

  app.get("/units/:id", managers, async (request, reply) => {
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

    if (body.endDate <= body.startDate) {
      return reply.code(400).send({ error: "invalid_dates", message: "Lease end date must be after the start date" });
    }

    const email = body.email?.trim().toLowerCase() || null;
    const result = await db.transaction(async (tx) => {
      let tenantUserId: string | null = null;
      if (email) {
        const [existing] = await tx
          .select({ id: users.id, role: users.role, phone: users.phone, workspaceId: users.workspaceId })
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        if (existing) {
          if (existing.role !== "tenant" || (existing.workspaceId && existing.workspaceId !== workspaceId)) {
            throw Object.assign(
              new Error("That email is already used by another account. Use a different email for this tenant."),
              { statusCode: 409 },
            );
          }
          if ((existing.phone ?? "") !== body.phone.trim()) {
            throw Object.assign(
              new Error(
                "A tenant account with this email uses a different phone number. Match the number they signed up with, or use a different email.",
              ),
              { statusCode: 409 },
            );
          }
          tenantUserId = existing.id;
          if (!existing.workspaceId) {
            await tx.update(users).set({ workspaceId }).where(eq(users.id, existing.id));
          }
        } else {
          const [created] = await tx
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

      const [tenant] = await tx
        .insert(tenants)
        .values({
          workspaceId,
          userId: tenantUserId,
          name: body.name.trim(),
          phone: body.phone.trim(),
          email,
        })
        .returning();

      const [lease] = await tx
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

      await createChargeSchedule(
        {
          leaseId: lease.id,
          startDate: body.startDate,
          endDate: body.endDate,
          rentKobo: body.rentKobo,
          frequency: body.frequency,
          installments: body.installments,
        },
        tx,
      );

      await tx.update(units).set({ status: "occupied", rentKobo: body.rentKobo, frequency: body.frequency }).where(eq(units.id, id));

      await tx.insert(activity).values({
        workspaceId,
        type: "tenant",
        title: "New tenant added",
        subtitle: `${tenant.name} joined ${row.unit.label} · ${row.property.name}`,
      });

      return { tenant, lease };
    });

    return reply
      .code(201)
      .send({ ...result, loginEmail: email, temporaryPassword: email ? "haven2026" : null });
  });
}

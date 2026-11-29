import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import { leases, maintenanceRequests, properties, tenants, units } from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import { initials } from "../lib/money.js";

const openStatuses = new Set(["new", "assigned", "in_progress"]);

export async function houseRoutes(app: FastifyInstance) {
  app.get("/houses", { preHandler: [requireUser, requireRole("owner")] }, async (request) => {
    const workspaceId = workspaceOf(request);

    const propertyRows = await db
      .select()
      .from(properties)
      .where(eq(properties.workspaceId, workspaceId))
      .orderBy(asc(properties.createdAt));
    const propertyIds = propertyRows.map((p) => p.id);

    const unitRows = propertyIds.length
      ? await db.select().from(units).where(inArray(units.propertyId, propertyIds)).orderBy(asc(units.label))
      : [];
    const unitIds = unitRows.map((u) => u.id);

    const leaseRows = unitIds.length
      ? await db
          .select({
            unitId: leases.unitId,
            tenantId: tenants.id,
            tenantName: tenants.name,
            tenantPhone: tenants.phone,
            tenantEmail: tenants.email,
          })
          .from(leases)
          .innerJoin(tenants, eq(leases.tenantId, tenants.id))
          .where(and(inArray(leases.unitId, unitIds), eq(leases.status, "active")))
      : [];

    const repairRows = await db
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
      .where(eq(maintenanceRequests.workspaceId, workspaceId))
      .orderBy(desc(maintenanceRequests.createdAt));

    const repairsByUnit = new Map<string, typeof repairRows>();
    for (const repair of repairRows) {
      if (!repair.unitId) continue;
      const list = repairsByUnit.get(repair.unitId) ?? [];
      list.push(repair);
      repairsByUnit.set(repair.unitId, list);
    }
    const leaseByUnit = new Map(leaseRows.map((lease) => [lease.unitId, lease]));

    const houses = propertyRows.map((property) => {
      const houseUnits = unitRows
        .filter((unit) => unit.propertyId === property.id)
        .map((unit) => {
          const lease = leaseByUnit.get(unit.id);
          const complaints = repairsByUnit.get(unit.id) ?? [];
          return {
            id: unit.id,
            label: unit.label,
            status: unit.status,
            rentKobo: Number(unit.rentKobo),
            bedrooms: unit.bedrooms,
            tenant: lease
              ? {
                  id: lease.tenantId,
                  name: lease.tenantName,
                  initials: initials(lease.tenantName),
                  phone: lease.tenantPhone,
                  email: lease.tenantEmail,
                  complaints,
                  openCount: complaints.filter((c) => openStatuses.has(c.status)).length,
                }
              : null,
          };
        });

      const tenants = houseUnits.flatMap((unit) =>
        unit.tenant ? [{ ...unit.tenant, unitId: unit.id, unitLabel: unit.label }] : [],
      );
      const complaintsCount = tenants.reduce((sum, tenant) => sum + tenant.complaints.length, 0);
      const openComplaints = tenants.reduce((sum, tenant) => sum + tenant.openCount, 0);

      return {
        id: property.id,
        name: property.name,
        address: property.address,
        city: property.city,
        state: property.state,
        tone: property.tone,
        photo: property.photo,
        listingStatus: property.listingStatus,
        landlordName: property.landlordName,
        landlordPhone: property.landlordPhone,
        unitCount: houseUnits.length,
        tenantCount: tenants.length,
        vacantCount: houseUnits.length - tenants.length,
        complaintsCount,
        openComplaints,
        units: houseUnits,
        tenants,
      };
    });

    return {
      houses,
      totals: {
        houses: houses.length,
        units: houses.reduce((sum, house) => sum + house.unitCount, 0),
        tenants: houses.reduce((sum, house) => sum + house.tenantCount, 0),
        openComplaints: houses.reduce((sum, house) => sum + house.openComplaints, 0),
      },
    };
  });
}
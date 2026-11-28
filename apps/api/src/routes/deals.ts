import type { FastifyInstance } from "fastify";
import { and, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { activity, properties, workspaces } from "../db/schema.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";

export async function dealRoutes(app: FastifyInstance) {
  app.get("/deals/:id", { preHandler: [requireUser, requireRole("owner", "agent")] }, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const { id } = request.params as { id: string };

    const [row] = await db
      .select()
      .from(activity)
      .where(and(eq(activity.id, id), eq(activity.workspaceId, workspaceId)))
      .limit(1);
    if (!row || row.meta.kind !== "deal") {
      return reply.code(404).send({ error: "not_found", message: "Deal not found" });
    }

    const metaPropertyId = typeof row.meta.propertyId === "string" ? row.meta.propertyId : null;
    const propertyName = typeof row.meta.propertyName === "string" ? row.meta.propertyName : null;

    let property: typeof properties.$inferSelect | undefined;
    if (metaPropertyId) {
      [property] = await db
        .select()
        .from(properties)
        .where(and(eq(properties.workspaceId, workspaceId), eq(properties.id, metaPropertyId)))
        .limit(1);
    }
    if (!property && propertyName) {
      [property] = await db
        .select()
        .from(properties)
        .where(and(eq(properties.workspaceId, workspaceId), eq(properties.name, propertyName)))
        .limit(1);
    }

    const [workspace] = await db
      .select({ name: workspaces.name })
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId))
      .limit(1);

    return {
      deal: {
        id: row.id,
        propertyName: propertyName ?? property?.name ?? "Property",
        city: typeof row.meta.city === "string" ? row.meta.city : property?.city ?? null,
        state: typeof row.meta.state === "string" ? row.meta.state : property?.state ?? null,
        partyName: typeof row.meta.partyName === "string" ? row.meta.partyName : null,
        listingStatus: row.meta.listingStatus === "sold" ? "sold" : "rented",
        amountKobo: Number(row.meta.amountKobo ?? 0),
        feeKobo: Number(row.meta.feeKobo ?? 0),
        closedAt: row.createdAt.toISOString(),
      },
      property: property
        ? {
            id: property.id,
            name: property.name,
            address: property.address,
            city: property.city,
            state: property.state,
            landlordName: property.landlordName,
            landlordPhone: property.landlordPhone,
          }
        : null,
      issuerName: workspace?.name ?? "Haven",
    };
  });
}
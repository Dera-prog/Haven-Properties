import type { FastifyInstance } from "fastify";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { activity, reminders } from "../db/schema.js";
import { buildBoard } from "../lib/rent.js";
import { requireRole, requireUser, workspaceOf } from "../lib/guards.js";
import {
  buildReminderBody,
  sendWhatsappReminder,
  waLink,
  whatsappConfigured,
  whatsappTo,
} from "../lib/whatsapp.js";

export async function reminderRoutes(app: FastifyInstance) {
  const managers = { preHandler: [requireUser, requireRole("owner", "agent")] };

  app.post("/reminders", managers, async (request, reply) => {
    const workspaceId = workspaceOf(request);
    const body = z.object({ leaseId: z.string().uuid() }).parse(request.body);

    const board = await buildBoard(workspaceId);
    const entry = board.entries.find((e) => e.leaseId === body.leaseId);
    if (!entry) {
      return reply.code(404).send({ error: "not_found", message: "This lease has no outstanding rent" });
    }

    const message = buildReminderBody(entry);
    const link = waLink(entry.tenantPhone, message);
    const configured = whatsappConfigured();

    const [row] = await db
      .insert(reminders)
      .values({
        workspaceId,
        leaseId: entry.leaseId,
        tenantId: entry.tenantId,
        createdBy: request.user!.id,
        mode: configured ? "auto" : "manual",
        status: configured ? "queued" : "manual",
        toPhone: whatsappTo(entry.tenantPhone),
        body: message,
      })
      .returning({ id: reminders.id });

    if (!configured) {
      await db.insert(activity).values({
        workspaceId,
        type: "reminder",
        title: "Reminder prepared",
        subtitle: `${entry.tenantName} · ${entry.unitLabel}, ${entry.propertyName}`,
      });
      return {
        reminderId: row.id,
        mode: "manual",
        status: "manual",
        body: message,
        waLink: link,
        tenantPhone: entry.tenantPhone,
      };
    }

    try {
      const sent = await sendWhatsappReminder(entry);
      await db
        .update(reminders)
        .set({ status: "sent", providerMessageId: sent.messageId, sentAt: new Date() })
        .where(eq(reminders.id, row.id));
      await db.insert(activity).values({
        workspaceId,
        type: "reminder",
        title: "Reminder sent",
        subtitle: `${entry.tenantName} · ${entry.unitLabel}, ${entry.propertyName} · WhatsApp`,
      });
      return {
        reminderId: row.id,
        mode: "auto",
        status: "sent",
        providerMessageId: sent.messageId,
        body: message,
        waLink: link,
        tenantPhone: entry.tenantPhone,
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : "WhatsApp could not send the reminder";
      await db
        .update(reminders)
        .set({ status: "failed", error: reason })
        .where(eq(reminders.id, row.id));
      await db.insert(activity).values({
        workspaceId,
        type: "reminder",
        title: "Reminder failed",
        subtitle: `${entry.tenantName} · ${entry.unitLabel}, ${entry.propertyName} · WhatsApp`,
      });
      return {
        reminderId: row.id,
        mode: "auto",
        status: "failed",
        error: reason,
        body: message,
        waLink: link,
        tenantPhone: entry.tenantPhone,
      };
    }
  });

  app.get("/reminders/:id", { preHandler: requireUser }, async (request, reply) => {
    const params = z.object({ id: z.string().uuid() }).parse(request.params);
    const [row] = await db
      .select({
        id: reminders.id,
        mode: reminders.mode,
        status: reminders.status,
        sentAt: reminders.sentAt,
        error: reminders.error,
      })
      .from(reminders)
      .where(and(eq(reminders.id, params.id), eq(reminders.workspaceId, workspaceOf(request))))
      .limit(1);
    if (!row) return reply.code(404).send({ error: "not_found", message: "Reminder not found" });
    return row;
  });
}

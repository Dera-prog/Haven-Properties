import type { FastifyInstance } from "fastify";
import { db } from "../db/index.js";
import { workspaces } from "../db/schema.js";
import { buildBoard } from "../lib/rent.js";
import { alreadyReminded, deliverReminder, shouldRemind, workspaceReminderPolicy } from "../lib/reminders.js";
import { whatsappConfigured } from "../lib/whatsapp.js";

export async function cronRoutes(app: FastifyInstance) {
  app.get("/cron/reminders", async (request, reply) => {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
      return reply.code(503).send({ error: "not_configured", message: "Cron secret is not configured" });
    }
    if (request.headers.authorization !== `Bearer ${secret}`) {
      return reply.code(401).send({ error: "unauthorized", message: "Invalid cron authorization" });
    }

    if (!whatsappConfigured()) {
      return {
        ok: true,
        whatsapp: false,
        detail: "WhatsApp is not configured, so no reminders were sent",
        sent: 0,
        failed: 0,
        skipped: 0,
      };
    }

    const workspaceRows = await db.select({ id: workspaces.id }).from(workspaces);
    let eligible = 0;
    let sent = 0;
    let failed = 0;
    let skipped = 0;

    for (const workspace of workspaceRows) {
      const policy = await workspaceReminderPolicy(workspace.id);
      if (!policy.whatsapp) continue;

      const board = await buildBoard(workspace.id);
      for (const entry of board.entries) {
        if (!shouldRemind(entry, policy.reminderDays)) continue;
        eligible += 1;
        if (await alreadyReminded(entry.chargeId)) {
          skipped += 1;
          continue;
        }
        const outcome = await deliverReminder({ workspaceId: workspace.id, entry });
        if (outcome.status === "failed") failed += 1;
        else sent += 1;
      }
    }

    return { ok: true, whatsapp: true, workspaces: workspaceRows.length, eligible, sent, failed, skipped };
  });
}

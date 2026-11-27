import type { FastifyInstance } from "fastify";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { reminders } from "../db/schema.js";
import { verifyWebhookSignature } from "../lib/whatsapp.js";

type StatusEntry = {
  id?: string;
  status?: string;
  errors?: { title?: string; message?: string }[];
};

type WebhookPayload = {
  entry?: { changes?: { value?: { statuses?: StatusEntry[] } }[] }[];
};

const STATUS_RANK: Record<string, number> = { queued: 0, sent: 1, delivered: 2, read: 3 };

// Meta sends delivery receipts out of order, so only move status forward, let
// a failure win over any receipt, and never clear a failure with a later one.
function shouldApply(current: string, next: string): boolean {
  if (current === "failed") return false;
  if (next === "failed") return true;
  const currentRank = STATUS_RANK[current] ?? -1;
  const nextRank = STATUS_RANK[next] ?? -1;
  return nextRank > currentRank;
}

export async function whatsappRoutes(app: FastifyInstance) {
  app.get("/whatsapp/webhook", async (request, reply) => {
    const expected = process.env.WHATSAPP_VERIFY_TOKEN;
    if (!expected) {
      return reply.code(503).send({ error: "not_configured", message: "WhatsApp webhook is not configured" });
    }
    const query = request.query as Record<string, string | undefined>;
    if (query["hub.mode"] === "subscribe" && query["hub.verify_token"] === expected && query["hub.challenge"]) {
      return reply.type("text/plain").send(query["hub.challenge"]);
    }
    return reply.code(403).send({ error: "forbidden", message: "Verification failed" });
  });

  app.post("/whatsapp/webhook", async (request, reply) => {
    if (!process.env.WHATSAPP_APP_SECRET) {
      return reply.code(503).send({ error: "not_configured", message: "WhatsApp webhook is not configured" });
    }
    const signature = request.headers["x-hub-signature-256"];
    if (!verifyWebhookSignature(request.rawBody, typeof signature === "string" ? signature : undefined)) {
      return reply.code(403).send({ error: "forbidden", message: "Invalid signature" });
    }

    const payload = request.body as WebhookPayload | null;
    const statuses = (payload?.entry ?? []).flatMap((entry) =>
      (entry.changes ?? []).flatMap((change) => change.value?.statuses ?? []),
    );

    for (const item of statuses) {
      if (!item.id || !item.status) continue;
      const [row] = await db
        .select({ id: reminders.id, status: reminders.status, error: reminders.error })
        .from(reminders)
        .where(eq(reminders.providerMessageId, item.id))
        .limit(1);
      if (!row || !shouldApply(row.status, item.status)) continue;

      const errorText =
        item.status === "failed"
          ? item.errors?.[0]?.title ?? item.errors?.[0]?.message ?? "WhatsApp reported a delivery failure"
          : null;
      await db
        .update(reminders)
        .set({ status: item.status, error: errorText })
        .where(eq(reminders.id, row.id));
    }

    return { received: true };
  });
}

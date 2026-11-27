import { and, eq, gte, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import { activity, reminders, userSettings, users } from "../db/schema.js";
import type { BoardEntry } from "./rent.js";
import {
  buildReminderBody,
  sendWhatsappReminder,
  waLink,
  whatsappConfigured,
  whatsappTo,
} from "./whatsapp.js";

export type ReminderOutcome = {
  reminderId: string;
  mode: "auto" | "manual";
  status: string;
  body: string;
  waLink: string;
  tenantPhone: string;
  providerMessageId?: string | null;
  error?: string;
};

export async function deliverReminder({
  workspaceId,
  entry,
  createdBy = null,
}: {
  workspaceId: string;
  entry: BoardEntry;
  createdBy?: string | null;
}): Promise<ReminderOutcome> {
  const message = buildReminderBody(entry);
  const link = waLink(entry.tenantPhone, message);
  const configured = whatsappConfigured();

  const [row] = await db
    .insert(reminders)
    .values({
      workspaceId,
      leaseId: entry.leaseId,
      tenantId: entry.tenantId,
      chargeId: entry.chargeId,
      createdBy,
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
}

export function shouldRemind(entry: BoardEntry, reminderDays: number): boolean {
  if (entry.status === "overdue") return true;
  if (entry.status === "paid") return false;
  return entry.dueInDays <= reminderDays;
}

// One automatic reminder per charge: a successful one blocks future runs, and
// a failed attempt is not retried for six hours so the cron cannot hammer Meta.
export async function alreadyReminded(chargeId: string): Promise<boolean> {
  const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
  const [recent] = await db
    .select({ id: reminders.id })
    .from(reminders)
    .where(
      and(
        eq(reminders.chargeId, chargeId),
        eq(reminders.mode, "auto"),
        inArray(reminders.status, ["queued", "sent", "delivered", "read"]),
      ),
    )
    .limit(1);
  if (recent) return true;
  const [retryable] = await db
    .select({ id: reminders.id })
    .from(reminders)
    .where(and(eq(reminders.chargeId, chargeId), eq(reminders.mode, "auto"), gte(reminders.createdAt, sixHoursAgo)))
    .limit(1);
  return Boolean(retryable);
}

export async function workspaceReminderPolicy(workspaceId: string): Promise<{
  whatsapp: boolean;
  reminderDays: number;
}> {
  const [row] = await db
    .select({ whatsapp: userSettings.whatsapp, reminderDays: userSettings.reminderDays })
    .from(users)
    .leftJoin(userSettings, eq(userSettings.userId, users.id))
    .where(and(eq(users.workspaceId, workspaceId), eq(users.role, "owner")))
    .orderBy(users.createdAt)
    .limit(1);
  const days = Math.min(Math.max(row?.reminderDays ?? 3, 0), 30);
  return { whatsapp: row?.whatsapp ?? true, reminderDays: days };
}

import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("owner"), // owner | agent | caretaker | tenant
  status: text("status").notNull().default("active"), // active | pending | denied
  isAdmin: boolean("is_admin").notNull().default(false),
  avatarTone: text("avatar_tone").notNull().default("navy"),
  moveInDate: date("move_in_date"),
  preferredUnit: text("preferred_unit"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userSettings = pgTable("user_settings", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  whatsapp: boolean("whatsapp").notNull().default(true),
  sms: boolean("sms").notNull().default(true),
  email: boolean("email").notNull().default(true),
  reminderDays: integer("reminder_days").notNull().default(3),
});

export const properties = pgTable("properties", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  tone: text("tone").notNull().default("forest"),
  photo: text("photo"),
  landlordName: text("landlord_name"),
  landlordPhone: text("landlord_phone"),
  listingStatus: text("listing_status").notNull().default("available"), // available | rented | sold
  partyName: text("party_name"),
  agentFeeKobo: bigint("agent_fee_kobo", { mode: "number" }).notNull().default(0),
  dealAmountKobo: bigint("deal_amount_kobo", { mode: "number" }).notNull().default(0),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const units = pgTable(
  "units",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    rentKobo: bigint("rent_kobo", { mode: "number" }).notNull(),
    frequency: text("frequency").notNull().default("monthly"),
    status: text("status").notNull().default("vacant"), // occupied | vacant
    bedrooms: integer("bedrooms").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("units_property_idx").on(t.propertyId)],
);

export const tenants = pgTable("tenants", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const leases = pgTable("leases", {
  id: uuid("id").primaryKey().defaultRandom(),
  unitId: uuid("unit_id")
    .notNull()
    .references(() => units.id, { onDelete: "cascade" }),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  rentKobo: bigint("rent_kobo", { mode: "number" }).notNull(),
  frequency: text("frequency").notNull().default("monthly"),
  installments: integer("installments").notNull().default(1),
  virtualAccountNumber: text("virtual_account_number").notNull(),
  virtualBank: text("virtual_bank").notNull().default("Wema Bank"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const charges = pgTable(
  "charges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leaseId: uuid("lease_id")
      .notNull()
      .references(() => leases.id, { onDelete: "cascade" }),
    dueDate: date("due_date").notNull(),
    amountKobo: bigint("amount_kobo", { mode: "number" }).notNull(),
    label: text("label").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("charges_lease_idx").on(t.leaseId), index("charges_due_idx").on(t.dueDate)],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    chargeId: uuid("charge_id").references(() => charges.id, { onDelete: "set null" }),
    leaseId: uuid("lease_id")
      .notNull()
      .references(() => leases.id, { onDelete: "cascade" }),
    amountKobo: bigint("amount_kobo", { mode: "number" }).notNull(),
    method: text("method").notNull().default("transfer"), // transfer | cash | card
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
    reference: text("reference").notNull(),
    note: text("note"),
    recordedBy: uuid("recorded_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payments_lease_idx").on(t.leaseId)],
);

export const paymentAttempts = pgTable(
  "payment_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leaseId: uuid("lease_id")
      .notNull()
      .references(() => leases.id, { onDelete: "cascade" }),
    chargeId: uuid("charge_id").references(() => charges.id, { onDelete: "set null" }),
    reference: text("reference").notNull().unique(),
    amountKobo: bigint("amount_kobo", { mode: "number" }).notNull(),
    status: text("status").notNull().default("pending"), // pending | paid | failed
    channel: text("channel"),
    provider: text("provider").notNull().default("paystack"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [index("payment_attempts_lease_idx").on(t.leaseId)],
);

export const subscriptionPayments = pgTable(
  "subscription_payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    plan: text("plan").notNull(), // growth | portfolio
    reference: text("reference").notNull().unique(),
    amountKobo: bigint("amount_kobo", { mode: "number" }).notNull(),
    status: text("status").notNull().default("pending"), // pending | paid | failed
    channel: text("channel"),
    periodStart: timestamp("period_start", { withTimezone: true }),
    periodEnd: timestamp("period_end", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [index("subscription_payments_workspace_idx").on(t.workspaceId)],
);

export const maintenanceRequests = pgTable(
  "maintenance_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id").references(() => units.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull().default("other"),
    description: text("description").notNull().default(""),
    urgency: text("urgency").notNull().default("normal"),
    status: text("status").notNull().default("new"), // new | assigned | in_progress | resolved
    reportedBy: uuid("reported_by").references(() => users.id, { onDelete: "set null" }),
    assigneeId: uuid("assignee_id").references(() => users.id, { onDelete: "set null" }),
    photos: jsonb("photos").$type<string[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [index("repairs_workspace_idx").on(t.workspaceId)],
);

export const maintenanceMessages = pgTable("maintenance_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  requestId: uuid("request_id")
    .notNull()
    .references(() => maintenanceRequests.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const activity = pgTable(
  "activity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // payment | repair | reminder | tenant
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("activity_workspace_idx").on(t.workspaceId)],
);

export const announcements = pgTable("announcements", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const landlordPayouts = pgTable(
  "landlord_payouts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    landlordKey: text("landlord_key").notNull(),
    landlordName: text("landlord_name").notNull(),
    month: text("month").notNull(), // YYYY-MM
    amountKobo: bigint("amount_kobo", { mode: "number" }).notNull(),
    method: text("method").notNull().default("transfer"), // transfer | cash | card
    reference: text("reference"),
    note: text("note"),
    recordedBy: uuid("recorded_by").references(() => users.id, { onDelete: "set null" }),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("landlord_payouts_workspace_month_idx").on(t.workspaceId, t.landlordKey, t.month)],
);

export const reminders = pgTable(
  "reminders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    leaseId: uuid("lease_id")
      .notNull()
      .references(() => leases.id, { onDelete: "cascade" }),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "set null" }),
    chargeId: uuid("charge_id").references(() => charges.id, { onDelete: "set null" }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    channel: text("channel").notNull().default("whatsapp"),
    mode: text("mode").notNull().default("manual"), // auto | manual
    status: text("status").notNull().default("queued"), // queued | sent | delivered | read | failed | manual
    toPhone: text("to_phone").notNull(),
    body: text("body").notNull(),
    providerMessageId: text("provider_message_id"),
    error: text("error"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("reminders_workspace_idx").on(t.workspaceId),
    index("reminders_lease_idx").on(t.leaseId),
    index("reminders_charge_idx").on(t.chargeId),
  ],
);

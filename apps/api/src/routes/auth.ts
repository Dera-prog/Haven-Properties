import type { FastifyInstance } from "fastify";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { activity, properties, tenants, userSettings, users, workspaces } from "../db/schema.js";
import { hashPassword, signToken, verifyPassword, type SessionUser } from "../lib/auth.js";
import { isAdminAccount, requireUser } from "../lib/guards.js";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

const registerSchema = z.object({
  name: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().trim().regex(/^\d{11}$/, "Enter an 11-digit phone number"),
  password: z.string().min(11, "Use at least 11 characters"),
  role: z.enum(["owner", "agent"]).optional(),
  workspaceName: z.string().min(2).optional(),
});

const tenantRegisterSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().trim().regex(/^\d{11}$/, "Enter an 11-digit phone number"),
  password: z.string().min(11, "Use at least 11 characters"),
  moveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid move-in date").optional(),
  preferredUnit: z.string().trim().max(60, "Keep the unit description under 60 characters").optional(),
});

export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/login", async (request, reply) => {
    const body = loginSchema.parse(request.body);
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, body.email.trim().toLowerCase()))
      .limit(1);
    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      return reply.code(401).send({ error: "invalid_credentials", message: "Email or password is incorrect" });
    }
    if (user.status === "pending") {
      return reply.code(403).send({
        error: "pending_approval",
        message:
          "Your access request is still waiting for approval. Once the Haven team approves it, sign in with the same email and password.",
      });
    }
    if (user.status === "denied") {
      return reply.code(403).send({
        error: "access_denied",
        message: "Your access request was declined. Email support@haven.ng if you think this is a mistake.",
      });
    }
    const [workspace] = user.workspaceId
      ? await db.select().from(workspaces).where(eq(workspaces.id, user.workspaceId)).limit(1)
      : [];
    const session: SessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as SessionUser["role"],
      workspaceId: user.workspaceId,
      isAdmin: isAdminAccount({ email: user.email, isAdmin: user.isAdmin }),
    };
    return {
      token: signToken(session),
      user: { ...session, phone: user.phone, workspaceName: workspace?.name ?? null },
    };
  });

  app.post("/auth/register", async (request, reply) => {
    const body = registerSchema.parse(request.body);
    const email = body.email.trim().toLowerCase();
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      return reply.code(409).send({ error: "email_taken", message: "An account with this email already exists" });
    }
    const role = body.role ?? "owner";
    const firstName = body.name.trim().split(" ")[0];
    const [workspace] = await db
      .insert(workspaces)
      .values({ name: body.workspaceName?.trim() || `${firstName}'s ${role === "agent" ? "agency" : "portfolio"}` })
      .returning();
    const [user] = await db
      .insert(users)
      .values({
        workspaceId: workspace.id,
        name: body.name.trim(),
        email,
        phone: body.phone.trim(),
        passwordHash: hashPassword(body.password),
        role,
        status: "pending",
      })
      .returning();
    await db.insert(userSettings).values({ userId: user.id });

    return reply.code(202).send({
      status: "pending",
      message:
        "Request received. The Haven team reviews every new account — once yours is approved, sign in with the email and password you just used.",
    });
  });

  app.post("/auth/tenant/register", async (request, reply) => {
    const body = tenantRegisterSchema.parse(request.body);
    const email = body.email.trim().toLowerCase();
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      return reply.code(409).send({
        error: "email_taken",
        message: "An account with this email already exists. Sign in instead — your landlord can share the password.",
      });
    }
    const [user] = await db
      .insert(users)
      .values({
        workspaceId: null,
        name: body.name,
        email,
        phone: body.phone.trim(),
        passwordHash: hashPassword(body.password),
        role: "tenant",
        status: "pending",
        moveInDate: body.moveInDate ?? null,
        preferredUnit: body.preferredUnit || null,
      })
      .returning();
    await db.insert(userSettings).values({ userId: user.id });

    return reply.code(202).send({
      status: "pending",
      message:
        "Request received. The Haven team reviews every new account — once yours is approved, sign in with the email and password you just used.",
    });
  });

  app.get("/auth/me", { preHandler: requireUser }, async (request) => {
    const user = request.user!;
    const [workspace] = user.workspaceId
      ? await db.select().from(workspaces).where(eq(workspaces.id, user.workspaceId)).limit(1)
      : [];
    const [row] = await db
      .select({ phone: users.phone, moveInDate: users.moveInDate, preferredUnit: users.preferredUnit })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, user.id)).limit(1);
    return {
      ...user,
      phone: row?.phone ?? null,
      moveInDate: row?.moveInDate ?? null,
      preferredUnit: row?.preferredUnit ?? null,
      workspaceName: workspace?.name ?? null,
      settings: settings ?? { whatsapp: true, sms: true, email: true, reminderDays: 3 },
    };
  });

  app.get("/profile", { preHandler: requireUser }, async (request, reply) => {
    const [row] = await db.select().from(users).where(eq(users.id, request.user!.id)).limit(1);
    if (!row) return reply.code(404).send({ error: "not_found", message: "Account not found" });
    const [workspace] = row.workspaceId
      ? await db.select().from(workspaces).where(eq(workspaces.id, row.workspaceId)).limit(1)
      : [];
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, row.id)).limit(1);

    let counts = { properties: 0, tenants: 0, team: 0, sold: 0, rented: 0 };
    if (row.workspaceId) {
      const propertyRows = await db
        .select({ id: properties.id })
        .from(properties)
        .where(eq(properties.workspaceId, row.workspaceId));
      const tenantRows = await db
        .select({ id: tenants.id })
        .from(tenants)
        .where(eq(tenants.workspaceId, row.workspaceId));
      const teamRows = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.workspaceId, row.workspaceId), inArray(users.role, ["owner", "agent", "caretaker"])));
      const dealRows = await db
        .select({ meta: activity.meta })
        .from(activity)
        .where(eq(activity.workspaceId, row.workspaceId));
      const deals = dealRows.map((deal) => deal.meta).filter((meta) => meta.kind === "deal");
      counts = {
        properties: propertyRows.length,
        tenants: tenantRows.length,
        team: teamRows.length,
        sold: deals.filter((meta) => meta.listingStatus === "sold").length,
        rented: deals.filter((meta) => meta.listingStatus === "rented").length,
      };
    }

    return {
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        role: row.role,
        workspaceId: row.workspaceId,
        moveInDate: row.moveInDate,
        preferredUnit: row.preferredUnit,
        createdAt: row.createdAt,
      },
      workspace: workspace ? { id: workspace.id, name: workspace.name } : null,
      settings: settings ?? { whatsapp: true, sms: true, email: true, reminderDays: 3 },
      counts,
    };
  });

  app.patch("/profile", { preHandler: requireUser }, async (request) => {
    const body = z
      .object({
        name: z.string().trim().min(2, "Enter your full name").max(80, "That name is too long"),
        phone: z.string().trim().regex(/^\d{11}$/, "Enter an 11-digit phone number"),
        moveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid move-in date").nullable(),
        preferredUnit: z.string().trim().max(60, "Keep the unit description under 60 characters").nullable(),
      })
      .partial()
      .parse(request.body);

    const patch: { name?: string; phone?: string; moveInDate?: string | null; preferredUnit?: string | null } = {};
    if (body.name !== undefined) patch.name = body.name;
    if (body.phone !== undefined) patch.phone = body.phone;
    if (body.moveInDate !== undefined) patch.moveInDate = body.moveInDate || null;
    if (body.preferredUnit !== undefined) patch.preferredUnit = body.preferredUnit || null;
    if (Object.keys(patch).length === 0) {
      throw Object.assign(new Error("Nothing to update"), { statusCode: 400 });
    }

    const [updated] = await db.update(users).set(patch).where(eq(users.id, request.user!.id)).returning();
    return {
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        role: updated.role,
        workspaceId: updated.workspaceId,
        moveInDate: updated.moveInDate,
        preferredUnit: updated.preferredUnit,
      },
    };
  });

  app.post("/profile/password", { preHandler: requireUser }, async (request, reply) => {
    const body = z
      .object({
        currentPassword: z.string().min(1, "Enter your current password"),
        newPassword: z.string().min(11, "Use at least 11 characters").max(200, "That password is too long"),
      })
      .parse(request.body);

    const [row] = await db.select().from(users).where(eq(users.id, request.user!.id)).limit(1);
    if (!row || !verifyPassword(body.currentPassword, row.passwordHash)) {
      return reply.code(400).send({ error: "invalid_password", message: "Your current password is incorrect" });
    }
    if (verifyPassword(body.newPassword, row.passwordHash)) {
      return reply.code(400).send({ error: "same_password", message: "Choose a password you have not used before" });
    }

    await db.update(users).set({ passwordHash: hashPassword(body.newPassword) }).where(eq(users.id, row.id));
    return { ok: true };
  });
}

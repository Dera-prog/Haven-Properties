import type { FastifyInstance } from "fastify";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { userSettings, users, workspaces } from "../db/schema.js";
import { hashPassword, signToken, verifyPassword, type SessionUser } from "../lib/auth.js";
import { requireUser } from "../lib/guards.js";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

const registerSchema = z.object({
  name: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().min(7, "Enter a valid phone number"),
  password: z.string().min(8, "Use at least 8 characters"),
  workspaceName: z.string().min(2).optional(),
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
    const [workspace] = user.workspaceId
      ? await db.select().from(workspaces).where(eq(workspaces.id, user.workspaceId)).limit(1)
      : [];
    const session: SessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as SessionUser["role"],
      workspaceId: user.workspaceId,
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
    const [workspace] = await db
      .insert(workspaces)
      .values({ name: body.workspaceName?.trim() || `${body.name.split(" ")[0]}'s portfolio` })
      .returning();
    const [user] = await db
      .insert(users)
      .values({
        workspaceId: workspace.id,
        name: body.name.trim(),
        email,
        phone: body.phone.trim(),
        passwordHash: hashPassword(body.password),
        role: "owner",
      })
      .returning();
    await db.insert(userSettings).values({ userId: user.id });

    const session: SessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: "owner",
      workspaceId: workspace.id,
    };
    return reply.code(201).send({
      token: signToken(session),
      user: { ...session, phone: user.phone, workspaceName: workspace.name },
    });
  });

  app.get("/auth/me", { preHandler: requireUser }, async (request) => {
    const user = request.user!;
    const [workspace] = user.workspaceId
      ? await db.select().from(workspaces).where(eq(workspaces.id, user.workspaceId)).limit(1)
      : [];
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, user.id)).limit(1);
    return {
      ...user,
      workspaceName: workspace?.name ?? null,
      settings: settings ?? { whatsapp: true, sms: true, email: true, reminderDays: 3 },
    };
  });
}

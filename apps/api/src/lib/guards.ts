import type { FastifyReply, FastifyRequest } from "fastify";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { verifyToken, type SessionUser } from "./auth.js";

declare module "fastify" {
  interface FastifyRequest {
    user?: SessionUser;
  }
}

export async function requireUser(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const header = request.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  const session = token ? verifyToken(token) : null;
  if (!session) {
    reply.code(401).send({ error: "unauthorized", message: "Sign in to continue" });
    return;
  }
  const [row] = await db
    .select({ role: users.role, name: users.name, email: users.email, workspaceId: users.workspaceId })
    .from(users)
    .where(eq(users.id, session.id))
    .limit(1);
  if (!row) {
    reply.code(401).send({ error: "unauthorized", message: "Account no longer exists" });
    return;
  }
  request.user = {
    id: session.id,
    name: row.name,
    email: row.email,
    role: row.role as SessionUser["role"],
    workspaceId: row.workspaceId,
  };
}

export function requireRole(...roles: SessionUser["role"][]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user || !roles.includes(request.user.role)) {
      reply.code(403).send({ error: "forbidden", message: "You do not have access to this action" });
    }
  };
}

export function workspaceOf(request: FastifyRequest): string {
  const id = request.user?.workspaceId;
  if (!id) throw Object.assign(new Error("No workspace assigned to this account"), { statusCode: 403 });
  return id;
}

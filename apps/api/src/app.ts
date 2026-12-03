import Fastify from "fastify";
import cors from "@fastify/cors";
import { ZodError } from "zod";
import { authRoutes } from "./routes/auth.js";
import { billingRoutes } from "./routes/billing.js";
import { dashboardRoutes } from "./routes/dashboard.js";
import { dealRoutes } from "./routes/deals.js";
import { historyRoutes } from "./routes/history.js";
import { houseRoutes } from "./routes/houses.js";
import { propertyRoutes } from "./routes/properties.js";
import { paymentRoutes } from "./routes/payments.js";
import { repairRoutes } from "./routes/repairs.js";
import { reportRoutes } from "./routes/reports.js";
import { settlementRoutes } from "./routes/settlements.js";
import { workspaceRoutes } from "./routes/workspace.js";
import { portalRoutes } from "./routes/portal.js";
import { reminderRoutes } from "./routes/reminders.js";
import { whatsappRoutes } from "./routes/whatsapp.js";
import { cronRoutes } from "./routes/cron.js";
import { adminRoutes } from "./routes/admin.js";

export async function buildApp() {
  const app = Fastify({ logger: false, bodyLimit: 6 * 1024 * 1024 });

  const origins = (process.env.WEB_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  await app.register(cors, {
    origin: (origin, cb) => {
      if (!origin || origins.includes(origin) || /\.vercel\.app$/.test(new URL(origin).hostname)) {
        cb(null, true);
      } else {
        cb(null, false);
      }
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  });

  // Keep the raw bytes so the WhatsApp webhook can check Meta's HMAC signature.
  app.addContentTypeParser("application/json", { parseAs: "buffer" }, (request, body, done) => {
    const buffer = typeof body === "string" ? Buffer.from(body) : body;
    request.rawBody = buffer;
    if (buffer.length === 0) return done(null, undefined);
    try {
      done(null, JSON.parse(buffer.toString("utf8")));
    } catch {
      const error = new Error("Invalid JSON body") as Error & { statusCode?: number };
      error.statusCode = 400;
      done(error, undefined);
    }
  });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: "validation_error",
        message: error.issues[0]?.message ?? "Invalid request",
      });
    }
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    if (status >= 500) console.error(error);
    return reply.status(status).send({
      error: status === 500 ? "server_error" : "request_error",
      message: status === 500 ? "Something went wrong" : (error as Error).message,
    });
  });

  app.get("/api/health", async () => ({ ok: true, service: "haven-api" }));

  await app.register(authRoutes, { prefix: "/api" });
  await app.register(adminRoutes, { prefix: "/api" });
  await app.register(dashboardRoutes, { prefix: "/api" });
  await app.register(historyRoutes, { prefix: "/api" });
  await app.register(dealRoutes, { prefix: "/api" });
  await app.register(propertyRoutes, { prefix: "/api" });
  await app.register(houseRoutes, { prefix: "/api" });
  await app.register(paymentRoutes, { prefix: "/api" });
  await app.register(billingRoutes, { prefix: "/api" });
  await app.register(repairRoutes, { prefix: "/api" });
  await app.register(reportRoutes, { prefix: "/api" });
  await app.register(settlementRoutes, { prefix: "/api" });
  await app.register(workspaceRoutes, { prefix: "/api" });
  await app.register(portalRoutes, { prefix: "/api" });
  await app.register(reminderRoutes, { prefix: "/api" });
  await app.register(whatsappRoutes, { prefix: "/api" });
  await app.register(cronRoutes, { prefix: "/api" });

  return app;
}

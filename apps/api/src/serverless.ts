import "./env.js";
import type { IncomingMessage, ServerResponse } from "node:http";
import { buildApp } from "./app.js";

type NodeHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

// Vercel's Node runtime hands us plain req/res, so we hand them straight to
// Fastify's underlying HTTP server instead of wrapping a Lambda event.
export function createHandler(): NodeHandler {
  let ready: ReturnType<typeof buildApp> | null = null;
  return async (req, res) => {
    if (!ready) ready = buildApp();
    const app = await ready;
    if (!app.server.listening) await app.ready();
    app.server.emit("request", req, res);
  };
}

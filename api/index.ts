import "../apps/api/src/env.js";
import { createHandler } from "../apps/api/src/serverless.js";

const handler = createHandler();

type VercelRequest = { url?: string };
type VercelResponse = unknown;

export default function apiHandler(req: VercelRequest, res: VercelResponse) {
  const url = new URL(req.url ?? "/", "http://haven.local");
  const captured = url.searchParams.get("__path");
  if (captured !== null) {
    url.searchParams.delete("__path");
    const search = url.searchParams.toString();
    req.url = `/api/${captured}${search ? `?${search}` : ""}`;
  }
  return handler(req as never, res as never);
}

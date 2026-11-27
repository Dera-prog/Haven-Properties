import "./env.js";
import { buildApp } from "./app.js";

const app = await buildApp();
const port = Number(process.env.PORT ?? 4000);

try {
  await app.listen({ port, host: "0.0.0.0" });
  console.log(`Haven API listening on http://localhost:${port}`);
} catch (error) {
  console.error(error);
  process.exit(1);
}

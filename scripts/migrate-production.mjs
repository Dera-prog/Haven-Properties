// Vercel runs this after the web build. Migrations only touch the production
// database, so preview builds and local builds stay out of the way.
import { spawnSync } from "node:child_process";

if (process.env.VERCEL_ENV !== "production") {
  console.log(`Skipping database migrations (VERCEL_ENV=${process.env.VERCEL_ENV ?? "local"})`);
  process.exit(0);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set, so migrations cannot run");
  process.exit(1);
}

const result = spawnSync("npm", ["run", "db:migrate", "-w", "@haven/api"], {
  stdio: "inherit",
  shell: true,
});
process.exit(result.status ?? 1);

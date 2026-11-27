import "./env.js";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./db/index.js";

await migrate(db, { migrationsFolder: "../../db/migrations" });
console.log("Migrations applied");
await pool.end();

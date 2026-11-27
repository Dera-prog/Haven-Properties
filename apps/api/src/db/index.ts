import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

const connectionString =
  process.env.DATABASE_URL ?? "postgres://haven:haven_dev_password@localhost:5433/haven";

const needsSsl = /neon\.tech|sslmode=require/.test(connectionString);

export const pool = new pg.Pool({
  connectionString,
  max: 5,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
});

export const db = drizzle(pool, { schema });
export { schema };

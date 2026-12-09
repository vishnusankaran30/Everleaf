import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export function hasDb(): boolean {
  return !!process.env.DATABASE_URL;
}

let _db: ReturnType<typeof make> | null = null;
function make() {
  return drizzle(neon(process.env.DATABASE_URL!), { schema });
}

/** Lazy so `next build` works without a database configured. */
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  return (_db ??= make());
}
export { schema };

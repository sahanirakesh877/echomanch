/**
 * Shared DATABASE_URL normalization without pulling Prisma/ws into Edge bundles.
 * On Vercel/serverless, force a tiny Prisma pool so we don't blow past DB connection caps.
 */
export function resolveDatabaseUrl(): string {
  let raw = process.env.DATABASE_URL?.trim() || "";
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    raw = raw.slice(1, -1).trim();
  }
  if (!raw) return "";
  try {
    const url = new URL(raw);
    url.searchParams.delete("channel_binding");
    if (!url.searchParams.has("sslmode")) {
      url.searchParams.set("sslmode", "require");
    }
    const isServerless =
      Boolean(process.env.VERCEL) ||
      process.env.DATABASE_FORCE_LOW_POOL === "1";
    if (isServerless && !url.searchParams.has("connection_limit")) {
      url.searchParams.set(
        "connection_limit",
        process.env.DATABASE_CONNECTION_LIMIT?.trim() || "1"
      );
    }
    if (isServerless && !url.searchParams.has("pool_timeout")) {
      url.searchParams.set("pool_timeout", "20");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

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
    // Keep pool tiny on serverless to avoid "too many connections" on small DB plans.
    // Prefer env override so hosts that reject unknown query params can disable it.
    const isServerless =
      Boolean(process.env.VERCEL) ||
      process.env.DATABASE_FORCE_LOW_POOL === "1";
    const disablePoolTweaks = process.env.DATABASE_DISABLE_POOL_TWEAKS === "1";
    if (isServerless && !disablePoolTweaks) {
      if (!url.searchParams.has("connection_limit")) {
        url.searchParams.set(
          "connection_limit",
          process.env.DATABASE_CONNECTION_LIMIT?.trim() || "1"
        );
      }
      if (!url.searchParams.has("pool_timeout")) {
        url.searchParams.set("pool_timeout", "20");
      }
    }
    return url.toString();
  } catch {
    return raw;
  }
}

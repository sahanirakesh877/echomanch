/**
 * Shared DATABASE_URL normalization without pulling Prisma/ws into Edge bundles.
 * On Vercel/serverless, force a tiny Prisma pool so we don't blow past DB connection caps.
 *
 * Prisma Postgres: prefer DATABASE_URL_POOLED / pooled.db.prisma.io for app traffic.
 * Direct db.prisma.io is capped (~5 usable on Free) and causes intermittent
 * "too many connections for role prisma_migration" under serverless scale-out.
 */
export function resolveDatabaseUrl(): string {
  const pooled = process.env.DATABASE_URL_POOLED?.trim() || "";
  let raw = (pooled || process.env.DATABASE_URL?.trim() || "");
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
    const disablePoolTweaks = process.env.DATABASE_DISABLE_POOL_TWEAKS === "1";

    // App traffic must use the managed pooler; keep direct host for CLI/migrate only.
    if (
      isServerless &&
      !disablePoolTweaks &&
      url.hostname === "db.prisma.io"
    ) {
      url.hostname = "pooled.db.prisma.io";
    }

    if (isServerless && !disablePoolTweaks) {
      // Always pin to 1 on serverless — overwrite any higher value baked into the URL.
      url.searchParams.set(
        "connection_limit",
        process.env.DATABASE_CONNECTION_LIMIT?.trim() || "1"
      );
      if (!url.searchParams.has("pool_timeout")) {
        url.searchParams.set("pool_timeout", "20");
      }
    }
    return url.toString();
  } catch {
    return raw;
  }
}

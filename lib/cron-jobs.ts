/**
 * Echo Manch — cron job registry + runner stubs.
 *
 * Human guide (VPS crontab + Vercel + curl examples):
 *   → docs/CRON.md
 *
 * Helper script for your own server:
 *   → scripts/run-cron-job.sh
 *
 * Do not enable vercel.json crons until you are ready.
 * Fill real logic later inside runPublishScheduled / runSendNotifications /
 * runRefreshMarketRates — routes already call these functions.
 */
import type { NextRequest } from "next/server";
import { apiError } from "@/lib/api-response";

export type CronJobDefinition = {
  /** Stable id used in API responses / logs */
  id: string;
  /** App route path (must exist under app/api/cron/) */
  path: string;
  /**
   * Vercel Cron schedule (UTC). Examples:
   * - every 5 min: every five minutes (star-slash-5 star star star star)
   * - every hour: 0 * * * *
   * - daily 00:30 UTC: 30 0 * * *
   */
  schedule: string;
  description: string;
  /** When false, do not include in vercelCronEntries() output */
  enableInVercel: boolean;
};

/** Canonical list — edit schedules / enableInVercel when you wire production crons. */
export const CRON_JOBS: readonly CronJobDefinition[] = [
  {
    id: "publish-scheduled",
    path: "/api/cron/publish-scheduled",
    schedule: "*/5 * * * *",
    description:
      "Publish articles with scheduledAt <= now (needs Article.scheduledAt field + real runner).",
    enableInVercel: false,
  },
  {
    id: "send-notifications",
    path: "/api/cron/send-notifications",
    schedule: "*/2 * * * *",
    description:
      "Drain push/email notification queue via lib/notification-dispatch (implement runner later).",
    enableInVercel: false,
  },
  {
    id: "refresh-market-rates",
    path: "/api/cron/refresh-market-rates",
    schedule: "0 */6 * * *",
    description:
      "Optional: warm NRB forex + FENEGOSIDA gold into cache/DB. Route can be added when needed.",
    enableInVercel: false,
  },
] as const;

/** Entries to paste into vercel.json "crons" when ready. */
export function vercelCronEntries(): Array<{ path: string; schedule: string }> {
  return CRON_JOBS.filter((j) => j.enableInVercel).map((j) => ({
    path: j.path,
    schedule: j.schedule,
  }));
}

export type CronAuthFailure = ReturnType<typeof apiError>;

/** Shared Bearer CRON_SECRET check for all /api/cron/* routes. */
export function assertCronAuth(request: NextRequest): CronAuthFailure | null {
  const secret = process.env.CRON_SECRET?.trim();
  const auth = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "")?.trim();
  if (!secret || !auth || auth !== secret) {
    return apiError("Unauthorized", 401);
  }
  return null;
}

export type CronRunResult = {
  ok: true;
  job: string;
  processed: number;
  note?: string;
  at: string;
};

/**
 * Scheduled publish runner — STUB.
 * Later: find drafts/pending with scheduledAt <= now, set PUBLISHED, invalidate cache.
 */
export async function runPublishScheduled(): Promise<CronRunResult> {
  return {
    ok: true,
    job: "publish-scheduled",
    processed: 0,
    note:
      "Stub ready. Add Article.scheduledAt, then publish due rows and revalidate tags.",
    at: new Date().toISOString(),
  };
}

/**
 * Notification queue runner — STUB.
 * Later: call notification-dispatch for queued jobs / digests.
 */
export async function runSendNotifications(): Promise<CronRunResult> {
  return {
    ok: true,
    job: "send-notifications",
    processed: 0,
    note:
      "Stub ready. Wire queue drain through lib/notification-dispatch.ts when enabling cron.",
    at: new Date().toISOString(),
  };
}

/**
 * Market rates warm-up — STUB (route optional).
 * Later: call fetchNrbForex / fetchNepalGoldRates and optionally persist.
 */
export async function runRefreshMarketRates(): Promise<CronRunResult> {
  return {
    ok: true,
    job: "refresh-market-rates",
    processed: 0,
    note:
      "Stub ready. Import lib/market-rates fetchers when you add /api/cron/refresh-market-rates.",
    at: new Date().toISOString(),
  };
}

import { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { assertCronAuth, runRefreshMarketRates } from "@/lib/cron-jobs";

/** Optional cron — enable in lib/cron-jobs.ts when you want scheduled rate warm-up. */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const denied = assertCronAuth(request);
  if (denied) return denied;
  return apiSuccess(await runRefreshMarketRates());
}

export async function POST(request: NextRequest) {
  return GET(request);
}

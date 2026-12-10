import { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { assertCronAuth, runSendNotifications } from "@/lib/cron-jobs";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const denied = assertCronAuth(request);
  if (denied) return denied;
  return apiSuccess(await runSendNotifications());
}

export async function POST(request: NextRequest) {
  return GET(request);
}

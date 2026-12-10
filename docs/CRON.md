# Echo Manch — Cron jobs (for later)

Use this file when you move to **your own domain** or **your own VPS**.  
Code registry + stubs: `lib/cron-jobs.ts`  
API routes: `app/api/cron/*`  
Vercel schedule list is empty for now (`vercel.json` → `"crons": []`).

All cron HTTP endpoints require:

```http
Authorization: Bearer <CRON_SECRET>
```

Set `CRON_SECRET` in `.env` / Vercel / VPS environment (long random string).

Replace `BASE_URL` below with your live site, for example:

- Now: `https://echomanch.vercel.app`
- Later: `https://echomanch.com` (or whatever domain you use)

---

## Job list (all tasks)

| # | Job id | URL path | Suggested schedule | What it should do | Status today |
|---|--------|----------|--------------------|-------------------|--------------|
| 1 | `publish-scheduled` | `/api/cron/publish-scheduled` | Every 5 minutes | Publish articles whose `scheduledAt` time has passed | Stub (auth OK, `processed: 0`) |
| 2 | `send-notifications` | `/api/cron/send-notifications` | Every 2 minutes | Send queued push / email notifications | Stub (auth OK, `processed: 0`) |
| 3 | `refresh-market-rates` | `/api/cron/refresh-market-rates` | Every 6 hours | Warm NRB forex + FENEGOSIDA gold into cache/DB | Stub (auth OK, `processed: 0`) |

### 1) Publish scheduled articles

- **Path:** `GET` or `POST` `{BASE_URL}/api/cron/publish-scheduled`
- **Suggested crontab:** `*/5 * * * *` (every 5 minutes)
- **Later implementation:** add `scheduledAt` on Article → find due rows → set `PUBLISHED` → invalidate cache
- **Code to fill:** `runPublishScheduled()` in `lib/cron-jobs.ts`

### 2) Send notifications

- **Path:** `GET` or `POST` `{BASE_URL}/api/cron/send-notifications`
- **Suggested crontab:** `*/2 * * * *` (every 2 minutes)
- **Later implementation:** drain notification queue (web push + email) via `lib/notification-dispatch.ts`
- **Code to fill:** `runSendNotifications()` in `lib/cron-jobs.ts`

### 3) Refresh market rates (optional)

- **Path:** `GET` or `POST` `{BASE_URL}/api/cron/refresh-market-rates`
- **Suggested crontab:** `0 */6 * * *` (every 6 hours)
- **Later implementation:** call `lib/market-rates.ts` fetchers; optionally save last good rates
- **Code to fill:** `runRefreshMarketRates()` in `lib/cron-jobs.ts`

---

## Manual test (any host)

```bash
export BASE_URL="https://echomanch.vercel.app"   # change later to your domain
export CRON_SECRET="your-secret-here"

curl -sS -H "Authorization: Bearer $CRON_SECRET" \
  "$BASE_URL/api/cron/publish-scheduled"

curl -sS -H "Authorization: Bearer $CRON_SECRET" \
  "$BASE_URL/api/cron/send-notifications"

curl -sS -H "Authorization: Bearer $CRON_SECRET" \
  "$BASE_URL/api/cron/refresh-market-rates"
```

Expect JSON like: `{ "success": true, "data": { "ok": true, "job": "...", "processed": 0, ... } }`  
`401` means wrong or missing `CRON_SECRET`.

---

## Option A — Own VPS (Linux crontab)

On the server (after the site is running under your domain):

```bash
crontab -e
```

Add lines (NPT ≈ UTC+5:45 — these examples use **server local time**; adjust if your VPS is UTC):

```cron
# Echo Manch crons — set BASE_URL and CRON_SECRET in the environment
# or hardcode them carefully (prefer env file).

*/5 * * * * curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" "https://YOUR_DOMAIN/api/cron/publish-scheduled" >/dev/null 2>&1
*/2 * * * * curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" "https://YOUR_DOMAIN/api/cron/send-notifications" >/dev/null 2>&1
0 */6 * * * curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" "https://YOUR_DOMAIN/api/cron/refresh-market-rates" >/dev/null 2>&1
```

Safer pattern (secrets in a file only root can read):

```bash
# /etc/echomanch-cron.env
BASE_URL=https://echomanch.com
CRON_SECRET=long-random-secret
```

```cron
*/5 * * * * . /etc/echomanch-cron.env; curl -fsS -H "Authorization: Bearer $CRON_SECRET" "$BASE_URL/api/cron/publish-scheduled" >/dev/null 2>&1
*/2 * * * * . /etc/echomanch-cron.env; curl -fsS -H "Authorization: Bearer $CRON_SECRET" "$BASE_URL/api/cron/send-notifications" >/dev/null 2>&1
0 */6 * * * . /etc/echomanch-cron.env; curl -fsS -H "Authorization: Bearer $CRON_SECRET" "$BASE_URL/api/cron/refresh-market-rates" >/dev/null 2>&1
```

Or use the helper script:

```bash
chmod +x scripts/run-cron-job.sh
./scripts/run-cron-job.sh publish-scheduled
```

Crontab example with the script:

```cron
*/5 * * * * cd /var/www/news && ./scripts/run-cron-job.sh publish-scheduled >/dev/null 2>&1
*/2 * * * * cd /var/www/news && ./scripts/run-cron-job.sh send-notifications >/dev/null 2>&1
0 */6 * * * cd /var/www/news && ./scripts/run-cron-job.sh refresh-market-rates >/dev/null 2>&1
```

---

## Option B — Vercel Cron (if you stay on Vercel)

1. Set `CRON_SECRET` in Vercel project env.
2. Open `lib/cron-jobs.ts` and set `enableInVercel: true` on the jobs you want **or** paste into `vercel.json`:

```json
{
  "crons": [
    { "path": "/api/cron/publish-scheduled", "schedule": "*/5 * * * *" },
    { "path": "/api/cron/send-notifications", "schedule": "*/2 * * * *" },
    { "path": "/api/cron/refresh-market-rates", "schedule": "0 */6 * * *" }
  ]
}
```

3. Redeploy. Vercel sends `Authorization: Bearer <CRON_SECRET>` automatically when `CRON_SECRET` is set.

**Note:** Vercel Cron schedules are in **UTC**.

---

## Checklist when you go live on your domain / VPS

- [ ] Site reachable at final `BASE_URL` (HTTPS)
- [ ] `CRON_SECRET` set in production env
- [ ] Manual `curl` tests return `success: true` (not 401)
- [ ] Implement real logic in `lib/cron-jobs.ts` runners (or leave stubs until needed)
- [ ] Add crontab (VPS) **or** `vercel.json` crons (Vercel)
- [ ] Confirm Resend mail works if notification emails are enabled
- [ ] Confirm VAPID keys if web push is enabled

---

## What you do NOT need to cron (already on-demand)

| Feature | How it updates |
|---------|----------------|
| Forex (NRB) | Fetched when `/api/utilities` is called (cached ~30 min) |
| Gold / silver | Same utilities API |
| Public pages cache | Next.js `revalidate` / tag invalidation on publish |

Cron for market rates is **optional** (warm cache). Site works without it.

---

## File map

| File | Role |
|------|------|
| `docs/CRON.md` | This guide (human) |
| `lib/cron-jobs.ts` | Job list + auth helper + runner stubs (code) |
| `app/api/cron/*/route.ts` | HTTP endpoints |
| `scripts/run-cron-job.sh` | VPS/helper curl script |
| `vercel.json` | Keep `"crons": []` until you enable Vercel Cron |

#!/usr/bin/env bash
# Call one Echo Manch cron HTTP job (for VPS crontab or manual tests).
# Usage:
#   export BASE_URL=https://echomanch.com
#   export CRON_SECRET=your-secret
#   ./scripts/run-cron-job.sh publish-scheduled
#   ./scripts/run-cron-job.sh send-notifications
#   ./scripts/run-cron-job.sh refresh-market-rates
#
# Full guide: docs/CRON.md

set -euo pipefail

JOB="${1:-}"
if [[ -z "$JOB" ]]; then
  echo "Usage: $0 <publish-scheduled|send-notifications|refresh-market-rates>" >&2
  exit 1
fi

BASE_URL="${BASE_URL:-${NEXT_PUBLIC_SITE_URL:-http://localhost:3000}}"
BASE_URL="${BASE_URL%/}"

if [[ -z "${CRON_SECRET:-}" ]]; then
  echo "CRON_SECRET is not set" >&2
  exit 1
fi

case "$JOB" in
  publish-scheduled|send-notifications|refresh-market-rates)
    PATH_SUFFIX="/api/cron/$JOB"
    ;;
  *)
    echo "Unknown job: $JOB" >&2
    exit 1
    ;;
esac

URL="${BASE_URL}${PATH_SUFFIX}"
echo "→ GET $URL"
curl -fsS -H "Authorization: Bearer ${CRON_SECRET}" "$URL"
echo

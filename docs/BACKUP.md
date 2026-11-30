# Database Backup & Recovery

Echo Manch uses **PostgreSQL** (Prisma Postgres in production; Neon may still be used in some environments).

## Automated backups

- Confirm your host’s backup / PITR options match your RPO needs.
- Run a **test restore** periodically before relying on backups in an incident.

## Manual export (optional)

Export schema + data with `pg_dump` using your **direct** (non-pooler) connection string:

```bash
pg_dump "$DATABASE_URL_UNPOOLED" --format=custom --file=echo-manch-backup.dump
```

Restore to a new database:

```bash
pg_restore --clean --if-exists --dbname="$TARGET_DATABASE_URL" echo-manch-backup.dump
```

> Use the pooler URL (`-pooler` host) for the app. Use the direct URL for `pg_dump` / `pg_restore`.

## After schema changes

Always run on production after deploy:

```bash
pnpm db:push
pnpm db:search-indexes
```

## Secret rotation

If `.env` was ever committed to git:

1. Rotate `DATABASE_URL` password.
2. Regenerate `NEXTAUTH_SECRET`, `RESEND_API_KEY`, Cloudinary keys.
3. Update all values in Vercel/hosting env settings.

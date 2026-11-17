#!/bin/sh
# Container start: check config, create/update tables, optionally load demo data, then start Next.js.
set -e

: "${DATABASE_URL:=file:/app/data/mitticheck.db}"
export DATABASE_URL

if [ -z "$SESSION_SECRET" ] || [ "$SESSION_SECRET" = "dev-only-secret-change-me-0123456789abcdef" ] || [ ${#SESSION_SECRET} -lt 32 ]; then
  echo "ERROR: set SESSION_SECRET to a random string of at least 32 characters (e.g. openssl rand -hex 32)." >&2
  exit 1
fi
if [ -z "$APP_URL" ]; then
  echo "WARNING: APP_URL is not set; SMS links and report QR codes will point to http://localhost:3000." >&2
fi

if [ "${SKIP_DB_PUSH:-0}" != "1" ]; then
  echo "Syncing database schema…"
  node node_modules/prisma/build/index.js db push --skip-generate
fi

if [ "${SEED_DEMO_DATA:-0}" = "1" ]; then
  if node scripts/db-is-empty.mjs; then
    echo "Empty database: loading demo data…"
    SEED_ALLOW_REMOTE=1 node node_modules/tsx/dist/cli.mjs prisma/seed.ts
  else
    echo "Database already has data; skipping demo data."
  fi
fi

echo "Starting MittiCheck on port ${PORT:-3000}"
# Always listen on all interfaces: Docker overwrites $HOSTNAME with the container ID, which would make
# Next.js bind only to that name and leave the proxy (Traefik/Dokploy) unable to connect ("Bad Gateway").
exec node node_modules/next/dist/bin/next start -H "${BIND_HOST:-0.0.0.0}" -p "${PORT:-3000}"

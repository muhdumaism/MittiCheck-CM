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

# Pick the Prisma provider from DATABASE_URL, so one image works with SQLite or PostgreSQL
# (no build argument needed). Regenerates the client only when the provider has to change.
case "$DATABASE_URL" in
  postgres://*|postgresql://*) WANT_PROVIDER=postgresql ;;
  file:*) WANT_PROVIDER=sqlite ;;
  *) echo "ERROR: DATABASE_URL must start with postgresql:// (or file: for SQLite)." >&2; exit 1 ;;
esac
if ! grep -Eq "^[[:space:]]*provider[[:space:]]*=[[:space:]]*\"$WANT_PROVIDER\"" prisma/schema.prisma; then
  echo "Switching database provider to $WANT_PROVIDER…"
  sed -i -E "s/^([[:space:]]*provider[[:space:]]*=[[:space:]]*)\"(sqlite|postgresql)\"/\1\"$WANT_PROVIDER\"/" prisma/schema.prisma
  node node_modules/prisma/build/index.js generate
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

# Ready-made labs, test types and upcoming slots. Never deletes or changes existing data, so it is safe
# on a live database; running it on every start also keeps the slot calendar filled 4 weeks ahead.
if [ "${SEED_CATALOG:-0}" = "1" ]; then
  echo "Adding ready-made labs, test types and slots (existing data is kept)…"
  node node_modules/tsx/dist/cli.mjs prisma/seed-catalog.ts || echo "WARNING: catalogue setup failed; starting anyway." >&2
fi

# SOIL CARE synthetic demonstration data (60 demo farmers, 40 bookings, 20 reports at real directory labs).
# Clearly labelled; skipped if already present. Remove later with: npx tsx prisma/seed-soilcare-demo.ts --remove
if [ "${SEED_SOILCARE_DEMO:-0}" = "1" ]; then
  echo "Adding SOIL CARE synthetic demo data (if not already present)…"
  node node_modules/tsx/dist/cli.mjs prisma/seed-soilcare-demo.ts || echo "WARNING: SOIL CARE demo import failed; starting anyway." >&2
fi

echo "Starting MittiCheck on port ${PORT:-3000}"
# Always listen on all interfaces: Docker overwrites $HOSTNAME with the container ID, which would make
# Next.js bind only to that name and leave the proxy (Traefik/Dokploy) unable to connect ("Bad Gateway").
exec node node_modules/next/dist/bin/next start -H "${BIND_HOST:-0.0.0.0}" -p "${PORT:-3000}"

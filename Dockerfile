# syntax=docker/dockerfile:1
# MittiCheck production image (works with Dokploy's "Dockerfile" build type).
#
#   docker build -t mitticheck .                                   # SQLite (default; mount a volume at /app/data)
#   docker build -t mitticheck --build-arg DB_PROVIDER=postgresql .  # PostgreSQL (set DATABASE_URL to a postgres:// URL)

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-bookworm-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---- dependencies (cached until package files change) ----
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund

# ---- build ----
FROM deps AS build
ARG DB_PROVIDER=sqlite
COPY . .
# Placeholders so the build can import server modules; real values come from the runtime environment.
ENV DATABASE_URL="file:/tmp/build.db" \
    SESSION_SECRET="build-time-placeholder-secret-0123456789abcdef" \
    APP_URL="http://localhost:3000"
RUN if [ "$DB_PROVIDER" = "postgresql" ]; then \
      node scripts/make-postgres-schema.mjs && cp prisma/postgres/schema.prisma prisma/schema.prisma; \
    fi \
 && npx prisma generate \
 && npx next build \
 && sed -i 's/\r$//' docker/entrypoint.sh \
 && rm -f prisma/*.db prisma/*.db-journal

# ---- runtime ----
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    BIND_HOST=0.0.0.0
COPY --from=build --chown=node:node /app/package.json /app/package-lock.json /app/next.config.ts /app/tsconfig.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/messages ./messages
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/src ./src
COPY --from=build --chown=node:node /app/scripts ./scripts
COPY --from=build --chown=node:node /app/docker ./docker
RUN mkdir -p /app/data && chown node:node /app/data
USER node
VOLUME ["/app/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["sh", "/app/docker/entrypoint.sh"]

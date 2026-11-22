# syntax=docker/dockerfile:1
# One image per app of the monorepo: `--target server` or `--target web`.
# Dokploy passes --target; without it, the APP_TARGET build arg picks the image.
ARG APP_TARGET=web

FROM node:24-alpine AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=true \
    LEFTHOOK=0 \
    NEXT_TELEMETRY_DISABLED=1
# Keep in sync with "packageManager" in the root package.json.
RUN npm install -g pnpm@11.11.0
WORKDIR /app

# --- Dependencies (cached while the package.json files do not change)
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/engine/package.json packages/engine/
COPY packages/protocol/package.json packages/protocol/
RUN pnpm install --frozen-lockfile

FROM deps AS source
COPY . .

# --- Game server: Hono + Socket.IO, built with tsc
FROM source AS server
RUN pnpm turbo run build --filter=@boom/server
ENV NODE_ENV=production \
    PORT=3001
USER node
WORKDIR /app/apps/server
EXPOSE 3001
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
    CMD wget -qO- "http://127.0.0.1:${PORT}/health" || exit 1
CMD ["node", "dist/src/index.js"]

# --- Website: Next.js. NEXT_PUBLIC_* values are baked into the bundle at build.
FROM source AS web
ARG NEXT_PUBLIC_SERVER_URL=http://localhost:3001
ARG NEXT_PUBLIC_SITE_URL=
ARG NEXT_PUBLIC_CONTACT_EMAIL=
# Search engine ownership and IndexNow: baked into the pages at build too.
ARG GOOGLE_SITE_VERIFICATION=
ARG BING_SITE_VERIFICATION=
ARG INDEXNOW_KEY=
ENV NEXT_PUBLIC_SERVER_URL=$NEXT_PUBLIC_SERVER_URL \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_CONTACT_EMAIL=$NEXT_PUBLIC_CONTACT_EMAIL \
    GOOGLE_SITE_VERIFICATION=$GOOGLE_SITE_VERIFICATION \
    BING_SITE_VERIFICATION=$BING_SITE_VERIFICATION \
    INDEXNOW_KEY=$INDEXNOW_KEY
RUN pnpm turbo run build --filter=@boom/web \
    && chown -R node:node /app/apps/web/.next
ENV NODE_ENV=production \
    PORT=3000
USER node
WORKDIR /app/apps/web
EXPOSE 3000
CMD ["sh", "-c", "exec node_modules/.bin/next start --hostname 0.0.0.0 --port ${PORT}"]

# --- Final image when no --target is given: APP_TARGET=server or web
FROM ${APP_TARGET}

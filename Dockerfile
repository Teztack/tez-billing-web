# Tezretail Web web image: Next.js standalone output on Node, non-root, healthchecked.
#
# Build arguments: Next.js fixes these at build time (the /api proxy target and every
# NEXT_PUBLIC_* value end up inside the build), so build one image per environment:
#   docker build --build-arg API_URL=https://api.example.com --build-arg NEXT_PUBLIC_APP_URL=https://app.example.com .
# API_URL is also read at runtime for server-side calls; set it in both places.

FROM oven/bun:1.4.3-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY . .
ARG API_URL=http://localhost:4046
ARG NEXT_PUBLIC_APP_URL=http://localhost:3046
ARG NEXT_PUBLIC_PLATFORM_DOMAIN=
ARG NEXT_PUBLIC_SENTRY_DSN=
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone NODE_ENV=production \
    API_URL=$API_URL NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_PLATFORM_DOMAIN=$NEXT_PUBLIC_PLATFORM_DOMAIN
ENV NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN
RUN bunx next build

FROM node:22.22.3-alpine AS runner
WORKDIR /app
ARG API_URL=http://localhost:4046
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 API_URL=$API_URL
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/robots.txt" > /dev/null || exit 1
CMD ["node", "server.js"]

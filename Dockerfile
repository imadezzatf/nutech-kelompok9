# ==========================================
# Stage 1: Builder
# Installs all dependencies (incl. dev) and builds artifact in dist/
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund

COPY src/ ./src/
COPY public/ ./public/
COPY scripts/ ./scripts/

ARG APP_VERSION=1.0.0
ENV APP_VERSION=${APP_VERSION}
RUN npm run build

# Install production-only dependencies into clean folder
RUN mkdir -p /prod_deps && cp package.json package-lock.json* /prod_deps/ \
  && cd /prod_deps && npm install --omit=dev --no-audit --no-fund

# ==========================================
# Stage 2: Production (minimal alpine image)
# No build tools, no tests, no full src/, no credentials, non-root user
# ==========================================
FROM node:22-alpine AS production

LABEL org.opencontainers.image.title="NuTech Digital E-Commerce" \
      org.opencontainers.image.description="Production Alpine image for NuTech Store" \
      org.opencontainers.image.source="https://github.com/imadezzatf/nutech-kelompok9-ecommerce"

ENV NODE_ENV=production
WORKDIR /app

COPY --from=builder /prod_deps/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/dist ./dist

RUN chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${APP_PORT:-3000}/health | grep -q '"healthy"' || exit 1

CMD ["node", "dist/server.js"]
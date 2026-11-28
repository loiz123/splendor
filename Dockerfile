# ============================================
# Dockerfile — Splendor Game Server
# 用于 Render.com / 任意 Docker 平台部署
# ============================================

# ---- Builder ----
FROM node:20-alpine AS builder
RUN npm install -g pnpm

WORKDIR /app

# 使用根 package.json（包含服务端所需的所有依赖）
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts

COPY tsconfig.json tsconfig.server.json ./
COPY src/ ./src/
RUN pnpm run server:build

# ---- Runner ----
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3001/health || exit 1

CMD ["node", "dist/server/index.js"]

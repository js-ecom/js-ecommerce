# Stage 1: Prune monorepo for api-gateway
FROM node:22-alpine AS pruner
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
RUN npm install -g pnpm@12.28.0
COPY . .
RUN pnpm dlx turbo@2.11.14 prune api-gateway --docker

# Stage 2: Install dependencies & build
FROM node:22-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
RUN npm install -g pnpm@12.28.0

COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --no-frozen-lockfile

COPY --from=pruner /app/out/full/ .
RUN pnpm --filter @jsecommerce/database run db:contract
RUN pnpm --filter @jsecommerce/ai-engine run build
RUN pnpm dlx turbo@2.11.14 run build --filter=api-gateway

# Stage 3: Production runner
FROM node:22-alpine AS runner
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nestjs && adduser --system --uid 1001 nestjs
COPY --from=builder --chown=nestjs:nestjs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nestjs /app/packages/database ./packages/database
COPY --from=builder --chown=nestjs:nestjs /app/apps/api-gateway/dist ./apps/api-gateway/dist
COPY --from=builder --chown=nestjs:nestjs /app/apps/api-gateway/package.json ./apps/api-gateway/package.json
COPY --from=builder --chown=nestjs:nestjs /app/apps/api-gateway/node_modules ./apps/api-gateway/node_modules
COPY --from=builder --chown=nestjs:nestjs /app/packages ./packages

USER nestjs
EXPOSE 4000

CMD ["node", "apps/api-gateway/dist/main.js"]

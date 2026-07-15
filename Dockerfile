# syntax=docker/dockerfile:1

# ---- deps: install once, reused by the build stage --------------------------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- builder: compile the standalone Next.js server --------------------------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The build reads/validates env vars (src/lib/env.ts) but only needs SOME of
# them to type-generate metadata; these placeholders satisfy that without
# baking real secrets into the image. Runtime values come from `docker run
# --env-file` / compose `env_file`, never from build args.
ENV MONGODB_URI=mongodb://127.0.0.1:27017/ojas \
    NEXT_PUBLIC_SITE_URL=http://localhost:3000 \
    NEXTAUTH_SECRET=build-time-placeholder-not-used-at-runtime \
    NEXTAUTH_URL=http://localhost:3000
RUN npm run build

# ---- runner: minimal image, non-root, only the standalone output -----------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000 HOSTNAME=0.0.0.0

CMD ["node", "server.js"]

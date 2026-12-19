FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.12.1 --activate

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ARG NEXT_PUBLIC_STAGING
ENV NEXT_PUBLIC_STAGING=$NEXT_PUBLIC_STAGING
ARG AF_RELEASE_TREE
RUN if [ -n "$AF_RELEASE_TREE" ]; then \
      echo "$AF_RELEASE_TREE" | grep -Eq '^[a-f0-9]{40}$' && printf '%s\n' "$AF_RELEASE_TREE" > public/af-release.txt; \
    fi
RUN pnpm build

FROM base AS runner
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
CMD ["node", "server.js"]

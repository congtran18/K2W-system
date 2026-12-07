# Use official Node.js 22 LTS Alpine base image
FROM node:22-alpine AS builder

WORKDIR /app

# Install pnpm globally
RUN npm install -g pnpm@8.15.0

# Copy workspace setup files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./

# Copy configurations and manifests of workspace packages
COPY packages/database/package.json ./packages/database/
COPY packages/ai/package.json ./packages/ai/
COPY packages/utils/package.json ./packages/utils/
COPY apps/api/package.json ./apps/api/

# Install dependencies (frozen lockfile for reproducible builds)
RUN pnpm install --frozen-lockfile

# Copy workspace source code
COPY packages/database ./packages/database
COPY packages/ai ./packages/ai
COPY packages/utils ./packages/utils
COPY apps/api ./apps/api

# Build all local packages in dependency order, then build the API
RUN pnpm --filter @k2w/database build && \
    pnpm --filter @k2w/ai build && \
    pnpm --filter @k2w/utils build && \
    pnpm --filter @k2w/api build

# --- Runtime Stage ---
FROM node:22-alpine

WORKDIR /app

RUN npm install -g pnpm@8.15.0

# Copy manifests and lockfile
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/database/package.json ./packages/database/
COPY packages/ai/package.json ./packages/ai/
COPY packages/utils/package.json ./packages/utils/
COPY apps/api/package.json ./apps/api/

# Install production-only dependencies
RUN pnpm install --prod --frozen-lockfile

# Copy built artifacts from builder stage
COPY --from=builder /app/packages/database/dist ./packages/database/dist
COPY --from=builder /app/packages/database/migrations ./packages/database/migrations
COPY --from=builder /app/packages/ai/dist ./packages/ai/dist
COPY --from=builder /app/packages/utils/dist ./packages/utils/dist
COPY --from=builder /app/apps/api/dist ./apps/api/dist

# Run as non-root user
RUN chown -R node:node /app
USER node

# Expose Hugging Face default port (7860) or runtime PORT override
ENV NODE_ENV=production
ENV PORT=7860
EXPOSE 7860

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 7860) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Run the API backend using pnpm script
CMD ["pnpm", "--filter", "@k2w/api", "start"]

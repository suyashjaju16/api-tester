# Multi-stage build for Web Dashboard
FROM node:18-alpine AS builder

# Install pnpm
RUN npm install -g pnpm

WORKDIR /app

# Copy package files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/openapi-core/package.json ./packages/openapi-core/
COPY packages/testgen/package.json ./packages/testgen/
COPY apps/web/package.json ./apps/web/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY packages/openapi-core ./packages/openapi-core
COPY packages/testgen ./packages/testgen
COPY apps/web ./apps/web

# Build packages and web app
RUN pnpm build

# Production stage
FROM node:18-alpine AS production

# Install pnpm
RUN npm install -g pnpm

WORKDIR /app

# Copy package files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/openapi-core/package.json ./packages/openapi-core/
COPY packages/testgen/package.json ./packages/testgen/
COPY apps/web/package.json ./apps/web/

# Install production dependencies
RUN pnpm install --frozen-lockfile --prod

# Copy built packages and web app
COPY --from=builder /app/packages/openapi-core/dist ./packages/openapi-core/dist
COPY --from=builder /app/packages/testgen/dist ./packages/testgen/dist
COPY --from=builder /app/apps/web/.next ./apps/web/.next
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/apps/web/package.json ./apps/web/

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Default command
WORKDIR /app/apps/web
ENTRYPOINT ["npm", "start"]

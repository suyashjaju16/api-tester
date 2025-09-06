# Multi-stage build for Mock Server
FROM node:18-alpine AS builder

# Install pnpm
RUN npm install -g pnpm

WORKDIR /app

# Copy package files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/openapi-core/package.json ./packages/openapi-core/
COPY apps/mock-server/package.json ./apps/mock-server/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY packages/openapi-core ./packages/openapi-core
COPY apps/mock-server ./apps/mock-server

# Build packages
RUN pnpm build

# Production stage
FROM node:18-alpine AS production

# Install pnpm
RUN npm install -g pnpm

WORKDIR /app

# Copy package files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/openapi-core/package.json ./packages/openapi-core/
COPY apps/mock-server/package.json ./apps/mock-server/

# Install production dependencies
RUN pnpm install --frozen-lockfile --prod

# Copy built packages
COPY --from=builder /app/packages/openapi-core/dist ./packages/openapi-core/dist
COPY --from=builder /app/apps/mock-server/dist ./apps/mock-server/dist

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 4010

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4010/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Default command
WORKDIR /app/apps/mock-server
ENTRYPOINT ["node", "dist/index.js"]
CMD ["--help"]

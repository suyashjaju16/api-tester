# Multi-stage build for CLI
FROM node:18-alpine AS builder

# Install pnpm
RUN npm install -g pnpm

WORKDIR /app

# Copy package files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/openapi-core/package.json ./packages/openapi-core/
COPY packages/testgen/package.json ./packages/testgen/
COPY apps/cli/package.json ./apps/cli/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY packages/openapi-core ./packages/openapi-core
COPY packages/testgen ./packages/testgen
COPY apps/cli ./apps/cli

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
COPY packages/testgen/package.json ./packages/testgen/
COPY apps/cli/package.json ./apps/cli/

# Install production dependencies
RUN pnpm install --frozen-lockfile --prod

# Copy built packages
COPY --from=builder /app/packages/openapi-core/dist ./packages/openapi-core/dist
COPY --from=builder /app/packages/testgen/dist ./packages/testgen/dist
COPY --from=builder /app/apps/cli/dist ./apps/cli/dist

# Make CLI executable
RUN chmod +x ./apps/cli/dist/index.js

# Create symlink for global access
RUN ln -s /app/apps/cli/dist/index.js /usr/local/bin/api-tester

# Set working directory
WORKDIR /workspace

# Default command
ENTRYPOINT ["api-tester"]
CMD ["--help"]

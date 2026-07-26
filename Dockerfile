FROM oven/bun:1.2-alpine AS base
WORKDIR /app

# Copy workspace source files
COPY . .

# Install dependencies and build core package
RUN bun install
RUN bun run build:core
RUN bun run build:local-mcp

# Refresh monorepo workspace symlinks
RUN bun install

# Default entrypoint for stdio MCP execution
CMD ["bun", "run", "packages/local-mcp/dist/index.js"]

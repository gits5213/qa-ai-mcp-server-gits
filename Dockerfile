# qa-ai-mcp-server-gits — Docker image for public/team distribution
# Includes Node.js + Playwright Chromium for locator discovery
FROM mcr.microsoft.com/playwright:v1.51.1-noble

WORKDIR /app

# Install dependencies first (better layer cache)
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# Copy source and build
COPY tsconfig.json ./
COPY src ./src
RUN npm install typescript && npm run build && npm uninstall typescript

# Runtime env
ENV NODE_ENV=production
ENV LOG_LEVEL=info
ENV PLAYWRIGHT_HEADLESS=true

# Persist generated artifacts when volume-mounted
VOLUME ["/app/src/output"]

# MCP uses stdio — run interactively with -i
ENTRYPOINT ["node", "dist/server.js"]

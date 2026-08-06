# ── Backend Dockerfile ──────────────────────────────────────────────────────
FROM node:20-alpine AS base

WORKDIR /app

# Install dependencies (npm install instead of npm ci for lock-file tolerance)
COPY package*.json ./
RUN npm install --omit=dev --ignore-scripts

# Copy source
COPY . .

EXPOSE 5001

HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5001/api/health || exit 1

CMD ["node", "server.js"]

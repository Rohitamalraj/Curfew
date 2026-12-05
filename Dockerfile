# Curfew: one container runs the fleet (agent + relayer + arb bot), the API, and serves the dashboard.

# ---- dashboard (static export, same-origin API) ----
FROM node:22-slim AS dashboard
WORKDIR /app/dashboard
COPY dashboard/package.json dashboard/package-lock.json ./
RUN npm ci
COPY dashboard/ ./
ENV NEXT_PUBLIC_API_URL=""
RUN npx next build

# ---- runtime ----
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
COPY scripts/package.json scripts/
COPY agent/package.json agent/
RUN npm ci && npm cache clean --force
COPY scripts/ scripts/
COPY agent/tsconfig.json agent/
COPY agent/src/ agent/src/
COPY --from=dashboard /app/dashboard/out dashboard/out
# Snapshot of the action log / history / agent state; copied to the volume on first boot only.
COPY deploy/seed/ /app/seed/
COPY deploy/start.sh /app/start.sh

ENV NODE_ENV=production \
    PORT=8080 \
    DATA_DIR=/data \
    STATIC_DIR=/app/dashboard/out \
    NODE_OPTIONS=--max-old-space-size=384
EXPOSE 8080
CMD ["sh", "/app/start.sh"]

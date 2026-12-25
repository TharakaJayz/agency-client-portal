# syntax=docker/dockerfile:1
# Multi-stage build for Cloud Run. Build from the repo root:
#   docker build -f apps/api/Dockerfile -t agency-api .

# ---- 1. Build: install the workspace, generate Prisma, compile, then make a
#         self-contained production folder with `pnpm deploy`.
FROM node:24-slim AS build
WORKDIR /repo
RUN corepack enable pnpm
COPY . .
RUN pnpm install --frozen-lockfile --filter @agency/api...
RUN pnpm --filter @agency/api build
RUN pnpm --filter @agency/api deploy --prod --legacy --ignore-scripts /out \
 && cp -r apps/api/dist /out/dist

# ---- 2. Runtime: only production dependencies and compiled code, non-root user.
FROM node:24-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
# Cloud Run sends traffic to $PORT (8080 by default)
ENV PORT=8080
EXPOSE 8080
CMD ["node", "dist/main.js"]

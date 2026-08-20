# syntax=docker/dockerfile:1

# Build and runtime are separated so the shipped image carries neither the
# TypeScript sources nor the toolchain that compiled them.

FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# Installed separately so the runtime image gets production dependencies only.
FROM node:24-alpine AS production-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./

# The node image ships an unprivileged user; nothing here needs root.
USER node

EXPOSE 3000

# Lets compose hold the frontend back until the API actually answers. Uses the
# built-in fetch rather than adding curl to the image.
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=6 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/index.js"]

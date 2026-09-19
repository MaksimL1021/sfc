# Production image for the landing (Next.js standalone output).
# Build from this directory:  docker build -t sfc-landing frontend/landing
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# sharp нужен next/image в standalone-режиме: без него оптимизация картинок не
# работает и Next пишет ошибку на каждом старте. В standalone-сборку он сам не
# попадает, поэтому ставим его прямо в рантайм-слой.
RUN npm install --no-save sharp
# standalone server + the assets it needs
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
EXPOSE 3000
CMD ["node", "server.js"]

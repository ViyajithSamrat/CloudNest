# Stage 1: Install dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

# Stage 2: Build the app
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Set production environment for build
ENV NODE_ENV=production
RUN npm run build

# Stage 3: Run the app
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
# Turbopack is not for production, so we disable it.
# We also don't need the full source code, only the build output.
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

EXPOSE 9002
CMD ["npm", "start", "--", "-p", "9002"]

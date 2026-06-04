# # Build a lightweight production image for the NestJS app
# FROM node:20-alpine AS builder
# WORKDIR /usr/src/app

# # Install dependencies
# COPY package.json package-lock.json ./
# RUN npm ci --production=false

# # Copy sources and build
# COPY . .
# RUN npm run build

# # Runtime image
# FROM node:20-alpine AS runtime
# WORKDIR /usr/src/app

# # Install only production deps
# COPY package.json package-lock.json ./
# RUN npm ci --production

# # Copy built artefacts and helper scripts
# COPY --from=builder /usr/src/app/dist ./dist
# COPY --from=builder /usr/src/app/node_modules ./node_modules
# COPY docker/wait-for-vpn.sh ./docker/wait-for-vpn.sh
# RUN chmod +x ./docker/wait-for-vpn.sh

# ENV NODE_ENV=production
# EXPOSE 3005

# # Wait for VPN to provide public IP (so network is ready), then start app
# CMD ["sh", "-c", "./docker/wait-for-vpn.sh && node dist/main.js"]

FROM node:20-alpine AS dev
WORKDIR /usr/src/app

# Copy package files first to leverage layer caching
COPY package.json package-lock.json ./

# Install all dependencies (including dev deps) for development
RUN npm ci --prefer-offline --no-audit --no-fund

# Copy application sources into the image (no runtime mount)
COPY . .

ENV NODE_ENV=development
EXPOSE 3005

# Start dev server (expects a start:dev script, e.g. "nest start --watch")
CMD ["npm", "run", "start:dev"]
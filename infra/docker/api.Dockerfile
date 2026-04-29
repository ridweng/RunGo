FROM node:20-alpine AS build
WORKDIR /app
RUN apk add --no-cache openssl libc6-compat
COPY package*.json ./
COPY apps ./apps
COPY packages ./packages
COPY tsconfig.base.json turbo.json ./
RUN npm ci
RUN npm run build -w @rungo/shared && npm run build -w @rungo/api

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl libc6-compat
COPY --from=build /app /app
RUN addgroup -S rungo && adduser -S rungo -G rungo
USER rungo
EXPOSE 3001
CMD ["npm", "run", "start", "-w", "@rungo/api"]

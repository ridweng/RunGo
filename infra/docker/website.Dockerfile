FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY apps ./apps
COPY packages ./packages
COPY tsconfig.base.json turbo.json ./
RUN npm ci
RUN npm run build -w @rungo/website

FROM node:20-alpine AS runtime
WORKDIR /app
RUN addgroup -S rungo && adduser -S rungo -G rungo
COPY --from=build --chown=rungo:rungo /app /app
USER rungo
EXPOSE 4321
CMD ["npm", "run", "preview", "-w", "@rungo/website"]

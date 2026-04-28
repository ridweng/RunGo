FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_API_URL=http://localhost:3001
ARG VITE_APP_ENV=development
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_APP_ENV=$VITE_APP_ENV
COPY package*.json ./
COPY apps ./apps
COPY packages ./packages
COPY tsconfig.base.json turbo.json ./
RUN npm ci
RUN npm run build -w @rungo/admin

FROM node:20-alpine AS runtime
WORKDIR /app
RUN addgroup -S rungo && adduser -S rungo -G rungo
COPY --from=build --chown=rungo:rungo /app /app
USER rungo
EXPOSE 5173
CMD ["npm", "run", "preview", "-w", "@rungo/admin"]

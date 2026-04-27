FROM node:20-alpine AS build
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build -w @rungo/website

FROM node:20-alpine AS runtime
WORKDIR /app
COPY --from=build /app /app
EXPOSE 4321
CMD ["npm", "run", "preview", "-w", "@rungo/website", "--", "--host", "0.0.0.0", "--port", "4321"]

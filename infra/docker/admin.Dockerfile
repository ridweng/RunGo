FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_API_URL=http://localhost:3001
ENV VITE_API_URL=$VITE_API_URL
COPY . .
RUN npm install
RUN npm run build -w @rungo/admin

FROM node:20-alpine AS runtime
WORKDIR /app
COPY --from=build /app /app
EXPOSE 5173
CMD ["npm", "run", "preview", "-w", "@rungo/admin", "--", "--host", "0.0.0.0", "--port", "5173"]

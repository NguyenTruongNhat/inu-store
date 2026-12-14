FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY frontend/INuStore.Web/package.json frontend/INuStore.Web/package-lock.json ./
RUN npm ci
COPY frontend/INuStore.Web/ ./
RUN npm run build

FROM nginx:1.28-alpine
COPY frontend/INuStore.Web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

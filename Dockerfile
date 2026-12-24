FROM node:26.15.1-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:1.30.9-alpine-slim
# The fixes that Alpine published since this version of the image.
RUN apk upgrade --no-cache
COPY nginx.conf /etc/nginx/nginx.conf.template
COPY start.sh /usr/local/bin/start.sh
COPY --from=build /app/dist /srv
LABEL org.opencontainers.image.source="https://github.com/WDAWT/front"
ARG APP_VERSION=0.0.0
ENV APP_VERSION=$APP_VERSION
# Numeric, so that Kubernetes can check runAsNonRoot.
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["start.sh"]
CMD []

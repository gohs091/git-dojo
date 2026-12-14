# syntax=docker/dockerfile:1

# ---- Build: UI (Vite) + server (tsc). The output is plain JavaScript, so this stage runs natively. ----
FROM --platform=$BUILDPLATFORM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- Runtime: Node + git, no npm dependencies. ----
FROM node:24-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends git \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/bin ./bin
COPY --from=build /app/lib ./lib
COPY --from=build /app/dist ./dist

# Inside the container the server must listen on all interfaces so the published port reaches it.
# Publish it to your own machine only:  docker run -p 127.0.0.1:4174:4174 ...
ENV HOST=0.0.0.0 \
    PORT=4174
EXPOSE 4174
USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s \
  CMD node -e "fetch('http://127.0.0.1:4174/api/scenarios').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

CMD ["node", "bin/git-dojo.js", "--no-open"]
